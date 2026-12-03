import { promises as fs } from 'node:fs';

/**
 * The owner's own voice (2026-12-02, "this should be the best way"): Gemini TTS reads the script, then ElevenLabs
 * Voice Changer (speech-to-speech) turns that take into the owner's Instant clone. ElevenLabs text-to-speech is NOT
 * used: its Malayalam pronunciation was very bad even with the clone. Settings are the ones the owner approved.
 */
export const CLONE_STS_MODEL = 'eleven_multilingual_sts_v2';
/** Firmer, deeper own voice (owner picked it 2026-12-03 over two deeper/brighter tries): about 1.4 semitones down,
 *  low-end lift, a little less boxiness, light presence and gentle compression. Applied after the Voice Changer. */
export const FIRM_VOICE_FILTER = 'rubberband=pitch=0.92:formant=shifted:pitchq=quality,equalizer=f=110:t=q:w=0.9:g=4,'
  + 'equalizer=f=380:t=q:w=1.2:g=-2,equalizer=f=3200:t=q:w=1:g=1.5,acompressor=threshold=-20dB:ratio=3:attack=8:release=120:makeup=2,'
  + 'loudnorm=I=-15.7:TP=-1.5:LRA=7';

export async function convertToClone(options: { apiKey: string; voiceId: string; input: string; output: string; signal?: AbortSignal }) {
  if (!options.apiKey) throw new Error('No ElevenLabs API key is set (Settings → API keys), so your own voice cannot be made.');
  if (!/^[A-Za-z0-9]{10,40}$/.test(options.voiceId)) throw new Error('No cloned voice is set for this account.');
  const audio = await fs.readFile(options.input);
  const form = new FormData();
  form.append('audio', new Blob([new Uint8Array(audio)], { type: options.input.endsWith('.mp3') ? 'audio/mpeg' : 'audio/wav' }), options.input.endsWith('.mp3') ? 'take.mp3' : 'take.wav');
  form.append('model_id', CLONE_STS_MODEL);
  form.append('remove_background_noise', 'false');
  form.append('voice_settings', JSON.stringify({ stability: 1.0, similarity_boost: 1.0 }));
  const url = `https://api.elevenlabs.io/v1/speech-to-speech/${options.voiceId}?output_format=mp3_44100_128`;
  const response = await fetch(url, { method: 'POST', headers: { 'xi-api-key': options.apiKey }, body: form, signal: options.signal });
  if (!response.ok) {
    const body = await response.text().catch(() => '');
    if (response.status === 401 && /payment/i.test(body)) throw new Error('ElevenLabs refused: there is a payment issue on the ElevenLabs account. Pay the open invoice there, then try again.');
    throw new Error(`ElevenLabs Voice Changer failed (${response.status}): ${body.slice(0, 300)}`);
  }
  await fs.writeFile(options.output, Buffer.from(await response.arrayBuffer()));
}
