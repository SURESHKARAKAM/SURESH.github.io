param([string]$Out, [string]$Voice = 'Microsoft Ravi')
Add-Type -AssemblyName System.Speech
$asm = [System.Speech.Synthesis.SpeechSynthesizer].Assembly.Location
Add-Type -ReferencedAssemblies @($asm, 'System.Collections', 'System.Runtime', 'System.Linq') -TypeDefinition @'
using System; using System.Collections.Generic; using System.Speech.Synthesis; using System.Speech.AudioFormat; using System.Globalization;
public static class Sayer {
  public static string Run(string voice, string ssml, string wav) {
    var v = new List<string>(); var w = new List<string>(); var ci = CultureInfo.InvariantCulture;
    using (var s = new SpeechSynthesizer()) {
      s.SelectVoice(voice); s.SetOutputToWaveFile(wav, new SpeechAudioFormatInfo(44100, AudioBitsPerSample.Sixteen, AudioChannel.Mono));
      s.VisemeReached += (o, e) => v.Add("[" + e.AudioPosition.TotalSeconds.ToString("0.###", ci) + "," + e.Duration.TotalSeconds.ToString("0.###", ci) + "," + e.Viseme + "]");
      s.SpeakProgress += (o, e) => w.Add("[" + e.AudioPosition.TotalSeconds.ToString("0.###", ci) + ",\"" + e.Text.Replace("\"", "") + "\"," + e.CharacterPosition + "]");
      s.SpeakSsml(ssml);
    }
    return "{\"visemes\":[" + string.Join(",", v) + "],\"words\":[" + string.Join(",", w) + "]}";
  }
}
'@
$ssml = @'
<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="en-IN"><prosody rate="-4%" pitch="+2%">
Hi! <break time="140ms"/> I'm Suresh Karakam. <break time="260ms"/> Welcome to my corner of the universe. <break time="420ms"/>
I'm an A I engineer at Capgemini, in Hyderabad. <break time="260ms"/> I build A I agents, with Microsoft Copilot Studio and Azure. <break time="420ms"/>
My agents answer from approved documents, <break time="90ms"/> show their sources, <break time="90ms"/> and ask a person, before anything critical runs. <break time="460ms"/>
Scroll down, <break time="80ms"/> and I'll show you what I've built.
</prosody></speak>
'@
[Sayer]::Run($Voice, $ssml, "$Out.wav") | Set-Content "$Out.json" -Encoding ascii
