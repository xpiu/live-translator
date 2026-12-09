const SAMPLE_RATE = 16000;

export async function capturePhrases(stream, onAudio, onError) {
  let context;
  let processor;
  function close() {
    stream.getTracks().forEach((track) => track.stop());
    if (processor) {
      processor.port.close();
      processor.disconnect();
    }
    if (context && context.state !== 'closed') context.close().catch(() => {});
  }
  try {
    context = new AudioContext({ sampleRate: SAMPLE_RATE });
    await context.audioWorklet.addModule('/phrase-processor.js');
    processor = new AudioWorkletNode(context, 'phrase-processor', { channelCount: 1 });
    processor.port.onmessage = ({ data: { speaking, pcm, offset } }) => {
      onAudio({
        speaking,
        wav: pcm && asWav(pcm),
        offset: pcm && offset * 1e7 / SAMPLE_RATE, // same timeline units as Azure
        duration: pcm && pcm.length * 1e7 / SAMPLE_RATE,
      });
    };
    processor.onprocessorerror = onError;
    stream.getAudioTracks().forEach((track) => track.addEventListener('ended', onError, { once: true }));
    context.createMediaStreamSource(stream).connect(processor);
    processor.connect(context.destination); // keep processing, with silent output
    await context.resume();
    return close;
  } catch (err) {
    close();
    throw err;
  }
}

function asWav(pcm) {
  const header = new DataView(new ArrayBuffer(44));
  header.setUint32(0, 0x52494646); // RIFF
  header.setUint32(4, 36 + pcm.byteLength, true);
  header.setUint32(8, 0x57415645); // WAVE
  header.setUint32(12, 0x666d7420); // fmt
  header.setUint32(16, 16, true);
  header.setUint16(20, 1, true); // PCM
  header.setUint16(22, 1, true); // mono
  header.setUint32(24, SAMPLE_RATE, true);
  header.setUint32(28, SAMPLE_RATE * 2, true);
  header.setUint16(32, 2, true);
  header.setUint16(34, 16, true);
  header.setUint32(36, 0x64617461); // data
  header.setUint32(40, pcm.byteLength, true);
  return new Blob([header.buffer, pcm], { type: 'audio/wav' });
}
