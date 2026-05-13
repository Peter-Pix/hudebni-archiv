import { aiChat } from "@/config/aiConfig";

export async function generateVisual(hook, trackTitle, mood, postType) {
  const system = `Jsi expert na vizuální umění pro hudební marketing. Piš anglicky. Odpovídej POUZE samotným promptem, bez úvodu nebo vysvětlení.`;
  const prompt = `Create a concise image generation prompt (max 40 words) for a ${postType} social media visual for a Czech rap/electronic track.
Track: "${trackTitle}"
Hook: "${hook}"
Mood: ${mood}
Style: underground hip-hop, dark aesthetic, minimal, typographic, Prague urban vibes. NO faces, NO text.`;

  let imagePrompt = await aiChat(system, prompt);
  imagePrompt = (imagePrompt || "").trim().slice(0, 200);

  const isStory = postType === "story";
  const width = isStory ? 1080 : 1080;
  const height = isStory ? 1920 : 1080;
  const encodedPrompt = encodeURIComponent(imagePrompt);

  return {
    prompt: imagePrompt,
    url: `https://image.pollinations.ai/prompt/${encodedPrompt}?width=${width}&height=${height}&model=flux&nologo=true&seed=${Date.now()}`,
    width,
    height
  };
}

export function getVariantUrls(basePrompt, postType = "foto", count = 3) {
  const isStory = postType === "story";
  const width = isStory ? 1080 : 1080;
  const height = isStory ? 1920 : 1080;
  return Array.from({ length: count }, (_, i) => ({
    id: i + 1,
    url: `https://image.pollinations.ai/prompt/${encodeURIComponent(basePrompt)}?width=${width}&height=${height}&model=flux&nologo=true&seed=${Math.floor(Math.random() * 99999) + i}`
  }));
}