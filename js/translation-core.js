/* Pure helpers used by the Paar worker and regression tests. */
(function(root){
  'use strict';
  const MODEL = 'udgamlabs/Paar-en-as';
  const VERSION = MODEL + ':q8:transformers-3.8.1:policy-1';
  function sentences(text) {
    return String(text).split(/\r?\n/).flatMap(line => {
      const s=line.trim();
      if(!s) return [];
      if(typeof Intl.Segmenter==='function') return Array.from(new Intl.Segmenter('en',{granularity:'sentence'}).segment(s), x=>x.segment.trim()).filter(Boolean);
      return s.split(/(?<=[.!?])\s+(?=[A-Z“"'])/).filter(Boolean);
    });
  }
  function fit(text, count, limit=127){
    if(count(text)<=limit) return [text];
    const words=text.split(/\s+/);
    if(words.length<2) return null;
    const middle=Math.ceil(words.length/2), a=fit(words.slice(0,middle).join(' '),count,limit), b=fit(words.slice(middle).join(' '),count,limit);
    return a&&b?a.concat(b):null;
  }
  function numerals(text){
    return (String(text).replace(/[০-৯]/g,c=>String(c.charCodeAt(0)-0x09e6)).match(/\d+(?:[.,:/-]\d+)*(?:%|°)?/g)||[]).sort().join('|');
  }
  function safeResult(source,out){
    return Boolean(out && /[\u0980-\u09ff]/.test(out) && numerals(source)===numerals(out)
      && !/[=<>±×÷√∑∫^]/.test(source));
  }
  root.PaarText={MODEL,VERSION,sentences,fit,numerals,safeResult};
})(globalThis);
