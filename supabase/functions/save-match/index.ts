import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, apikey, x-client-info, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return Response.json(
      { success: false, error: "Method not allowed." },
      { status: 405, headers: corsHeaders }
    );
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    const authHeader = req.headers.get("Authorization");

    if (!authHeader) {
      throw new Error("Login required.");
    }

    const userClient = createClient(supabaseUrl, anonKey, {
      global: {
        headers: { Authorization: authHeader },
      },
    });

    const {
      data: { user },
      error: authError,
    } = await userClient.auth.getUser();

    if (authError || !user) {
      throw new Error("Invalid user session.");
    }

    const adminClient = createClient(
      supabaseUrl,
      serviceKey,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    const body = await req.json();

    // Verify whether the logged-in user is an admin.
    const { data: isAdmin, error: adminCheckError } =
      await userClient.rpc("is_admin");

    if (adminCheckError) {
      throw new Error("Could not verify admin permission.");
    }

    // ==========================================
    // PART 1: UPDATE MATCH STATUS
    // ==========================================

    if (body.match_id !== undefined) {
      const { match_id, status } = body;

      if (
        !Number.isInteger(match_id) ||
        !["confirmed", "rejected"].includes(status)
      ) {
        throw new Error("Invalid match status information.");
      }

      // Find the existing match.
      const { data: match, error: matchError } =
        await adminClient
          .from("matches")
          .select("id, lost_item_id, found_item_id")
          .eq("id", match_id)
          .maybeSingle();

      if (matchError || !match) {
        throw new Error("Match not found.");
      }

      // Regular users can update only matches
      // connected to their own lost/found reports.
      if (!isAdmin) {
        const { data: lostItem, error: lostError } =
          await adminClient
            .from("lost_items")
            .select("user_id")
            .eq("id", match.lost_item_id)
            .maybeSingle();

        if (lostError || !lostItem) {
          throw new Error("Lost item not found.");
        }

        const { data: foundItem, error: foundError } =
          await adminClient
            .from("found_items")
            .select("user_id")
            .eq("id", match.found_item_id)
            .maybeSingle();

        if (foundError || !foundItem) {
          throw new Error("Found item not found.");
        }

        if (
          lostItem.user_id !== user.id &&
          foundItem.user_id !== user.id
        ) {
          throw new Error(
            "You are not authorized to update this match."
          );
        }
      }

      // Update only the status.
      const { data: updatedMatch, error: updateError } =
        await adminClient
          .from("matches")
          .update({ status })
          .eq("id", match_id)
          .select("id, status")
          .maybeSingle();

      if (updateError) {
        throw updateError;
      }

      if (!updatedMatch) {
        throw new Error("Match status could not be updated.");
      }

      return Response.json(
        {
          success: true,
          message: `Match ${status} successfully.`,
          match: updatedMatch,
        },
        { headers: corsHeaders }
      );
    }

    // ==========================================
    // PART 2: SAVE NEW AI MATCH
    // ==========================================

    const {
      lost_item_id,
      found_item_id,
      similarity_score,
    } = body;

    if (
      !Number.isInteger(lost_item_id) ||
      !Number.isInteger(found_item_id) ||
      typeof similarity_score !== "number" ||
      !Number.isFinite(similarity_score) ||
      similarity_score < 0 ||
      similarity_score > 100
    ) {
      throw new Error("Invalid match information.");
    }

    const { data: lostItem, error: lostError } =
      await adminClient
        .from("lost_items")
        .select("id, user_id")
        .eq("id", lost_item_id)
        .maybeSingle();

    if (lostError || !lostItem) {
      throw new Error("Lost item not found.");
    }

    const { data: foundItem, error: foundError } =
      await adminClient
        .from("found_items")
        .select("id, user_id")
        .eq("id", found_item_id)
        .maybeSingle();

    if (foundError || !foundItem) {
      throw new Error("Found item not found.");
    }

    // Allow the report owner or an admin to create the match.
    if (
      !isAdmin &&
      lostItem.user_id !== user.id &&
      foundItem.user_id !== user.id
    ) {
      throw new Error(
        "You are not authorized to create this match."
      );
    }

    const { error: saveError } = await adminClient
      .from("matches")
      .upsert(
        {
          lost_item_id,
          found_item_id,
          similarity_score,
          status: "pending",
        },
        {
          onConflict: "lost_item_id,found_item_id",
          ignoreDuplicates: true,
        }
      );

    if (saveError) {
      throw saveError;
    }

    return Response.json(
      {
        success: true,
        message: "Match saved successfully.",
      },
      { headers: corsHeaders }
    );

  } catch (error) {
    return Response.json(
      {
        success: false,
        error:
          error instanceof Error
            ? error.message
            : "Match operation failed.",
      },
      {
        status: 400,
        headers: corsHeaders,
      }
    );
  }
});