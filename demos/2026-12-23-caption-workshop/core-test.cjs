const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
class Element{
 constructor(tag='div'){this.tag=tag;this.children=[];this.className='';this.listeners={};this.value='';this.disabled=false;this.textContent='';this.classList={toggle:(c,b)=>{this.className=this.className.split(' ').filter(x=>x!==c).concat(b?[c]:[]).join(' ')}}}
 setAttribute(){} addEventListener(k,f){this.listeners[k]=f} append(...items){this.children.push(...items)} appendChild(i){this.append(i)} replaceChildren(){this.children=[]} remove(){} click(){this.onclick?.();} querySelectorAll(sel){return this.children.filter(a=>a.className.split(' ').includes(sel.slice(1)))} querySelector(sel){return this.querySelectorAll(sel)[0]}
}
const els=new Map(),get=id=>{if(!els.has(id))els.set(id,new Element());return els.get(id)};
for(const [id,val] of Object.entries({locale:'zh',limit:'14',speed:'5'}))get(id).value=val;
let exported=[];const context=vm.createContext({Intl,console,Blob,URL:{createObjectURL:blob=>{exported.push(blob);return 'blob:test'},revokeObjectURL(){}},document:{getElementById:get,createElement:tag=>new Element(tag),body:new Element('body')},setTimeout:()=>1,clearTimeout:()=>{}});
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
assert.match(html,/<!doctype html>/i);const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];vm.runInContext(script,context);
const test=(src,max,locale)=>{
 const q=context.splitText(src,max,locale);
 assert(q.length>0);assert(q.every(t=>vm.runInContext('size',context)(t,locale)<=max));assert.equal(q.join('').replace(/\s/gu,''),src.replace(/\s/gu,''));
};
(async()=>{
 test('中文字词连续测试没有任何空格。',8,'zh');
 test('日本語の字幕を自然に分けることができます。',8,'ja');
 test('ทดสอบการแบ่งคำภาษาไทยในข้อความยาว',8,'th');
 test('LongwordABCDEFGHIJK and emojis 👩‍💻🚀',8,'en');
 test('你好，World!\n新一行。',4,'zh');
 get('sample').click();assert(Number(get('count').textContent)>3);assert(!get('srt').disabled);
 const rows=get('rows').children;
 const second=rows[1].children[1];second.value='修改后的字幕';second.listeners.input();assert.equal(get('preview').textContent,'修改后的字幕');
 get('srt').click();assert.match(await exported.at(-1).text(),/00:00:00,000 -->/);assert.match(await exported.at(-1).text(),/修改后的字幕/);
 get('json').click();const {segments}=JSON.parse(await exported.at(-1).text());assert.equal(segments[1].text,'修改后的字幕');assert(segments.every((seg,i)=>seg.end>seg.start&&(i===0||seg.start===segments[i-1].end)));
 get('txt').click();assert.match(await exported.at(-1).text(),/修改后的字幕/);
 get('limit').value='0';get('segment').click();assert.match(get('error').textContent,/有效/);get('limit').value='14';
 get('play').click();assert.match(get('play').textContent,/停止/);get('play').click();assert.match(get('play').textContent,/播放/);
 get('clear').click();assert.equal(get('count').textContent,0);assert(get('srt').disabled);
 console.log('PASS 5 multilingual/emoji segmentation cases + UI event bindings, edits, TXT/SRT/JSON content, timing continuity, invalid input, playback toggle and clear in Node VM with mock DOM.');
})().catch(e=>{console.error(e);process.exit(1)})
