import { createFileRoute } from "@tanstack/react-router";
import {
  NARRATION_LANGS,
  NARRATION_VOICE_ID,
  narrationText,
  type NarrationLang,
} from "@/features/welcome/tour-narration";

const fail = (status: number) =>
  new Response(null, { status, headers: { "Cache-Control": "no-store" } });

// Public on purpose (the tour also plays before any account data is loaded) but it only speaks the
// fixed tour texts from app.json. The CDN keeps each clip for a year, so ElevenLabs is called once
// per clip and text version, not once per user. The API key never leaves the server.
export const Route = createFileRoute("/api/public/tour-voice/$lang/$step")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const lang = params.lang as NarrationLang;
        if (!NARRATION_LANGS.includes(lang)) return fail(404);
        const text = narrationText(lang, params.step);
        if (!text) return fail(404);
        const key = process.env["ELEVENLABS_API_KEY"];
        if (!key) return fail(503);
        let res: Response;
        try {
          res = await fetch(
            `https://api.elevenlabs.io/v1/text-to-speech/${NARRATION_VOICE_ID}?output_format=mp3_44100_64`,
            {
              method: "POST",
              headers: {
                "xi-api-key": key,
                "Content-Type": "application/json",
                Accept: "audio/mpeg",
              },
              body: JSON.stringify({
                text,
                model_id: "eleven_multilingual_v2",
                language_code: lang,
                voice_settings: { stability: 0.5, similarity_boost: 0.8 },
              }),
            },
          );
        } catch {
          return fail(502);
        }
        if (!res.ok) {
          console.warn("[tour-voice] tts failed", res.status);
          return fail(502);
        }
        return new Response(await res.arrayBuffer(), {
          status: 200,
          headers: {
            "Content-Type": "audio/mpeg",
            "Cache-Control": "public, max-age=86400, s-maxage=31536000, immutable",
          },
        });
      },
    },
  },
});
