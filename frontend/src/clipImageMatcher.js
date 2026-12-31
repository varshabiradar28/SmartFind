import { pipeline, env } from "@huggingface/transformers";

// Allow the model to download in the browser.
env.allowLocalModels = false;

let imageModel = null;

async function getImageModel() {
  if (!imageModel) {
    imageModel = await pipeline(
      "image-feature-extraction",
      "Xenova/clip-vit-base-patch32",
      {
        dtype: "q8",
      }
    );
  }

  return imageModel;
}

// Check whether two image files are exactly identical.
export async function areImagesIdentical(
  firstImageUrl,
  secondImageUrl
) {
  if (!firstImageUrl || !secondImageUrl) {
    return false;
  }

  try {
    if (!globalThis.crypto?.subtle) {
      console.warn("Secure image hashing is unavailable.");
      return false;
    }

    const [firstResponse, secondResponse] = await Promise.all([
      fetch(firstImageUrl),
      fetch(secondImageUrl),
    ]);

    if (!firstResponse.ok || !secondResponse.ok) {
      throw new Error("Could not download both images.");
    }

    const [firstBuffer, secondBuffer] = await Promise.all([
      firstResponse.arrayBuffer(),
      secondResponse.arrayBuffer(),
    ]);

    if (firstBuffer.byteLength !== secondBuffer.byteLength) {
      return false;
    }

    const [firstHash, secondHash] = await Promise.all([
      crypto.subtle.digest("SHA-256", firstBuffer),
      crypto.subtle.digest("SHA-256", secondBuffer),
    ]);

    const firstBytes = new Uint8Array(firstHash);
    const secondBytes = new Uint8Array(secondHash);

    return firstBytes.every(
      (byte, index) => byte === secondBytes[index]
    );

  } catch (error) {
    console.warn(
      "Exact image comparison unavailable; using CLIP instead:",
      error
    );

    return false;
  }
}

function cosineSimilarity(a, b) {
  if (!a || !b || a.length !== b.length) {
    throw new Error("Invalid image feature vectors.");
  }

  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  if (!normA || !normB) return 0;

  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

export async function compareImages(
  lostImageUrl,
  foundImageUrl
) {
  if (!lostImageUrl || !foundImageUrl) {
    throw new Error("Both lost and found photos are required.");
  }

  try {
    const model = await getImageModel();

    const [lostFeatures, foundFeatures] = await Promise.all([
      model(lostImageUrl),
      model(foundImageUrl),
    ]);

    if (!lostFeatures?.data || !foundFeatures?.data) {
      throw new Error("The AI model did not return image features.");
    }

    const similarity = cosineSimilarity(
      lostFeatures.data,
      foundFeatures.data
    );

    const percentage = Math.round(
      Math.max(0, Math.min(1, similarity)) * 100
    );

    return {
      success: true,
      similarity_score: percentage,
    };

  } catch (error) {
    console.error("CLIP image comparison failed:", error);

    throw new Error(
      error.message || "Free AI image comparison failed."
    );
  }
}