import {describe,expect,it,vi} from 'vitest';
import type {ConnectionSummary} from '../../src/bridge/inference';
import {OPENAI_TRANSCRIBE_MODEL,SAMPLE_RATE,chooseVoiceConnection,transcribeOpenAI,wav} from './voice';

const second=Buffer.alloc(SAMPLE_RATE*2);
const connection=(id:string,provider:ConnectionSummary['provider'],status:ConnectionSummary['status']='ready'):ConnectionSummary=>({id,name:id,provider,status,baseUrl:''});


describe('voice instructions',()=>{
  it('uses the selected OpenAI connection, else the first one; never Claude, Kimi or a ChatGPT plan',()=>{
    const all=[connection('claude','anthropic'),connection('plan','chatgpt'),connection('oai','openai'),connection('oai2','openai'),connection('kimi','kimi')];
    expect(chooseVoiceConnection(all,'oai2')?.id).toBe('oai2');
    expect(chooseVoiceConnection(all,'claude')?.id).toBe('oai');
    expect(chooseVoiceConnection([connection('claude','anthropic'),connection('plan','chatgpt')],null)).toBeNull();
    expect(chooseVoiceConnection([connection('oai','openai','sign-in-required')],null)).toBeNull();
  });

  it('wraps PCM in a valid WAV header and refuses recordings that are too short, too long or odd-sized',async()=>{
    const file=wav(Buffer.from([1,2,3,4]));
    expect(file.subarray(0,4).toString()).toBe('RIFF');
    expect(file.readUInt32LE(24)).toBe(SAMPLE_RATE);
    expect(file.readUInt32LE(40)).toBe(4);
    const fetcher=vi.fn();
    await expect(transcribeOpenAI({apiKey:'k'},Buffer.alloc(100),fetcher as unknown as typeof fetch,new AbortController().signal)).rejects.toMatchObject({code:'VOICE_TOO_SHORT'});
    await expect(transcribeOpenAI({apiKey:'k'},Buffer.alloc(SAMPLE_RATE*2*91),fetcher as unknown as typeof fetch,new AbortController().signal)).rejects.toMatchObject({code:'VOICE_TOO_LONG'});
    await expect(transcribeOpenAI({apiKey:'k'},Buffer.alloc(SAMPLE_RATE*2+1),fetcher as unknown as typeof fetch,new AbortController().signal)).rejects.toMatchObject({code:'VOICE_INVALID'});
    expect(fetcher).not.toHaveBeenCalled();
  });

  it('sends OpenAI one WAV file with its transcription model and reads the text',async()=>{
    let seen:{url:string;init:RequestInit}|undefined;
    const fetcher=async(url:string|URL|Request,init?:RequestInit)=>{seen={url:String(url),init:init!};return new Response(JSON.stringify({text:'  use   cents, not floats '}),{headers:{'content-type':'application/json'}});};
    const text=await transcribeOpenAI({apiKey:'sk-synthetic'},second,fetcher as typeof fetch,new AbortController().signal);
    expect(text).toBe('use cents, not floats');
    expect(seen?.url).toBe('https://api.openai.com/v1/audio/transcriptions');
    expect((seen?.init.headers as Record<string,string>).authorization).toBe('Bearer sk-synthetic');
    // Parsed back the way a server would read it.
    const headers=seen?.init.headers as Record<string,string>;
    const form=await new Response(seen?.init.body as Uint8Array<ArrayBuffer>,{headers:{'content-type':headers['content-type']!}}).formData();
    expect(form.get('model')).toBe(OPENAI_TRANSCRIBE_MODEL);
    expect((form.get('file') as File).size).toBe(44+second.length);
    expect((form.get('file') as File).name).toBe('voice.wav');
    const refused=async()=>new Response('{}',{status:401});
    await expect(transcribeOpenAI({apiKey:'bad'},second,refused as typeof fetch,new AbortController().signal)).rejects.toMatchObject({code:'provider_credentials_invalid'});
    const silent=async()=>new Response(JSON.stringify({text:''}));
    await expect(transcribeOpenAI({apiKey:'k'},second,silent as typeof fetch,new AbortController().signal)).rejects.toMatchObject({code:'VOICE_EMPTY'});
  });
});
