import { supabase } from "./lib/supabaseClient";
import {
  compareImages,
  areImagesIdentical,
} from "./clipImageMatcher";

function normalizeText(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

function textSimilarity(first, second) {
  const a = new Set(normalizeText(first));
  const b = new Set(normalizeText(second));

  if (!a.size || !b.size) return 0;

  const common = [...a].filter((word) => b.has(word)).length;
  const total = new Set([...a, ...b]).size;

  return total ? (common / total) * 100 : 0;
}

function calculateDetailsScore(newItem, existingItem) {
  const categoryScore =
    String(newItem.category || "").toLowerCase() ===
    String(existingItem.category || "").toLowerCase()
      ? 100
      : 0;

  const nameScore = textSimilarity(
    newItem.item_name,
    existingItem.item_name
  );

  const descriptionScore = textSimilarity(
    newItem.description,
    existingItem.description
  );

  const locationScore = textSimilarity(
    newItem.location,
    existingItem.location
  );

  return Math.round(
    categoryScore * 0.35 +
    nameScore * 0.30 +
    descriptionScore * 0.20 +
    locationScore * 0.15
  );
}

export async function matchNewItem(itemType, newItem) {
  let checked = 0;
  let created = 0;

  try {
    // Verify login
    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError) throw sessionError;

    if (!session?.access_token) {
      throw new Error("Please log in again.");
    }

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();
    
    console.log("CURRENT LOGGED-IN USER ID:", user?.id);

    if (authError || !user) {
      throw new Error("Your login session is invalid.");
    }

    if (
      !newItem?.id ||
      (itemType !== "lost" && itemType !== "found")
    ) {
      throw new Error("Invalid item information.");
    }

    console.log("SmartFind AI matching started:", {
      itemType,
      userId: user.id,
      itemId: newItem.id,
    });

    // Get opposite item type
    const oppositeTable =
      itemType === "lost" ? "found_items" : "lost_items";

    const { data: existingItems, error: fetchError } =
      await supabase
        .from(oppositeTable)
        .select(
          "id, item_name, category, description, location, image_url"
        )
        .limit(50);

    if (fetchError) throw fetchError;

    if (!existingItems || existingItems.length === 0) {
      return { created: 0, checked: 0, error: null };
    }

    // Find the five best text-based candidates
    const candidates = existingItems
      .map((item) => ({
        item,
        detailsScore: calculateDetailsScore(newItem, item),
      }))
      .sort((a, b) => b.detailsScore - a.detailsScore)
      .slice(0, 5);

    for (const candidate of candidates) {
      const existingItem = candidate.item;
      const detailsScore = candidate.detailsScore;

      let finalScore = detailsScore;

      const lostImageUrl =
        itemType === "lost"
          ? newItem.image_url
          : existingItem.image_url;

      const foundImageUrl =
        itemType === "found"
          ? newItem.image_url
          : existingItem.image_url;

      // Compare images using CLIP AI
      // Compare exact photos first, then use CLIP AI.
if (lostImageUrl && foundImageUrl) {
  const exactMatch = await areImagesIdentical(
    lostImageUrl,
    foundImageUrl
  );

  if (exactMatch) {
    finalScore = 100;
    console.log("EXACT IMAGE MATCH: 100%");
  } else {
    const aiResult = await compareImages(
      lostImageUrl,
      foundImageUrl
    );

    if (!aiResult?.success) {
      throw new Error("Free CLIP photo comparison failed.");
    }

    const imageScore = Number(aiResult.similarity_score);

    if (!Number.isFinite(imageScore)) {
      throw new Error("CLIP returned an invalid image score.");
    }

    finalScore = Math.round(
      imageScore * 0.70 +
      detailsScore * 0.30
    );
  }
}
      checked++;

      console.log("AI MATCH SCORE:", finalScore);

      if (finalScore < 30) continue;

      const lostItemId =
        itemType === "lost"
          ? newItem.id
          : existingItem.id;

      const foundItemId =
        itemType === "found"
          ? newItem.id
          : existingItem.id;

      // Save using the deployed Supabase Edge Function
      const { data: saveData, error: saveError } =
        await supabase.functions.invoke("save-match", {
          body: {
            lost_item_id: lostItemId,
            found_item_id: foundItemId,
            similarity_score: finalScore,
          },
        });

      if (saveError) {
  let details = "";

  try {
    if (saveError.context) {
      const response = saveError.context.clone();
      const result = await response.json();
      details = result.error || JSON.stringify(result);
    }
  } catch (error) {
    console.error("Could not read function response:", error);
  }

  console.error("EDGE FUNCTION ERROR:", {
    message: saveError.message,
    details: details,
  });

  throw new Error(
    details || saveError.message || "Match saving failed."
  );
}

      if (!saveData?.success) {
        throw new Error(
          saveData?.error || "Match could not be saved."
        );
      }

      created++;

      console.log("MATCH SAVED:", {
        lostItemId,
        foundItemId,
        similarityScore: finalScore,
      });
    }

    return {
      created,
      checked,
      error: null,
    };

  } catch (error) {
    console.error("SmartFind AI matching error:", error);

    return {
      created: 0,
      checked,
      error: error.message || "AI matching failed.",
    };
  }
}