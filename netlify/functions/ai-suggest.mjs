export default async (req) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  const { personName, personAbout, personLookingFor, personTags, matchNames } = await req.json();

  if (!personName) {
    return Response.json({ error: "Missing person data" }, { status: 400 });
  }

  const apiKey = Netlify.env.get("OPENROUTER_API_KEY");
  if (!apiKey) {
    return Response.json(
      { error: "OPENROUTER_API_KEY not configured. Add it in Netlify environment variables." },
      { status: 500 }
    );
  }

  const prompt = `You are a networking advisor for a responsible tourism conference called Latitude. Given the following attendee profile, provide 2-3 concise, actionable networking suggestions. Focus on conversation starters, shared interests to explore, and specific collaboration ideas. Keep it practical and warm.

Attendee: ${personName}
What they do: ${personAbout || "Not specified"}
Looking for: ${personLookingFor || "Not specified"}
Expertise areas: ${(personTags || []).join(", ") || "Not specified"}
Top matches: ${(matchNames || []).join(", ") || "None identified"}

Provide suggestions in this format:
1. **Conversation starter**: A specific opening line or topic
2. **Collaboration idea**: A concrete way they could work with their top matches
3. **Strategic tip**: How to maximize this connection at the event

Keep each suggestion to 1-2 sentences. Be specific to their profile, not generic.`;

  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "meta-llama/llama-3.1-8b-instruct:free",
      messages: [{ role: "user", content: prompt }],
      max_tokens: 512,
      temperature: 0.7,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    console.error("OpenRouter error:", errText);
    return Response.json(
      { error: "AI service temporarily unavailable. Please try again." },
      { status: 502 }
    );
  }

  const data = await response.json();
  const suggestion = data.choices?.[0]?.message?.content || "No suggestions generated.";

  return Response.json({ suggestion });
};

export const config = {
  path: "/api/ai-suggest",
};
