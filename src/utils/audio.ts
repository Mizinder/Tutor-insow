/**
 * Client-side Text to Speech (TTS) helper utilizing Web Speech API with language and gender support
 */
export function speakText(
  text: string, 
  lang: 'en-US' | 'pt-BR' = 'en-US', 
  gender: 'male' | 'female' = 'female',
  speed: 'normal' | 'slow' = 'normal'
): Promise<boolean> {
  return new Promise((resolve) => {
    if (!('speechSynthesis' in window)) {
      console.warn('Web Speech API is not supported in this browser.');
      return resolve(false);
    }

    // Cancel any ongoing speech
    window.speechSynthesis.cancel();

    // Clean text from custom markdown or symbols before reading
    const cleanText = text.replace(/[*_`~]/g, '');

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = lang;
    
    // Configure speed rate
    utterance.rate = speed === 'slow' ? 0.55 : 1.0;
    
    const voices = window.speechSynthesis.getVoices();
    
    // Filter voices matching selected language prefix
    const matchingVoices = voices.filter(v => 
      v.lang.toLowerCase().replace('_', '-').startsWith(lang.toLowerCase().slice(0, 2))
    );

    let selectedVoice = null;

    if (matchingVoices.length > 0) {
      if (gender === 'male') {
        // Look for male voice keywords in voice names
        selectedVoice = matchingVoices.find(v => {
          const name = v.name.toLowerCase();
          return name.includes('male') || 
                 name.includes('daniel') || 
                 name.includes('david') || 
                 name.includes('antonio') || 
                 name.includes('julio') ||
                 name.includes('felipe') ||
                 name.includes('guy') ||
                 name.includes('george') ||
                 name.includes('ricardo');
        });
      } else {
        // Look for female voice keywords
        selectedVoice = matchingVoices.find(v => {
          const name = v.name.toLowerCase();
          return name.includes('female') || 
                 name.includes('maria') || 
                 name.includes('zira') || 
                 name.includes('heloisa') || 
                 name.includes('francisca') || 
                 name.includes('luciana') || 
                 name.includes('joana') ||
                 name.includes('susan') ||
                 name.includes('hazel');
        });
      }

      // Fallback to any voice of the selected language if no gender match
      if (!selectedVoice) {
        selectedVoice = matchingVoices[0];
      }
    }
    
    if (selectedVoice) {
      utterance.voice = selectedVoice;
    }

    utterance.onend = () => resolve(true);
    utterance.onerror = (e) => {
      console.error('Speech synthesis error:', e);
      resolve(false);
    };

    window.speechSynthesis.speak(utterance);
  });
}

