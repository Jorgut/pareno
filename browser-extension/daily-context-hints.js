// Limited editorial context hints, not general word-sense disambiguation.
globalThis.__parenoContextHints=(()=>{
 const rules={
 equity:[{gloss:'股权；权益资本',cue:/\b(shares?|shareholders?|ownership|capital|valuation|investors?)\b/i},{gloss:'公平；公正',cue:/\b(equality|fairness|justice|inclusion|inequality)\b/i}],
 circulation:[{gloss:'流线组织',cue:/\b(building|corridor|pedestrian|floor plan|lobby|stairs)\b/i},{gloss:'血液循环',cue:/\b(blood|heart|vascular|arteries|cardiac)\b/i}],
 architecture:[{gloss:'建筑；建筑设计',cue:/\b(building|facade|urban|architects?|construction)\b/i},{gloss:'系统架构',cue:/\b(software|microservices?|processors?|distributed system|network)\b/i}],
 inference:[{gloss:'模型推理',cue:/\b(model|gpu|neural|llm|tokens?)\b/i},{gloss:'推断',cue:/\b(evidence|conclusion|premises?|statistical|reasoning)\b/i}],
 retention:[{gloss:'用户留存',cue:/\b(users?|customers?|cohorts?|churn|subscription)\b/i},{gloss:'保留；存留',cue:/\b(data|records?|storage|deletion|policy)\b/i}]
 };
 function suggest(row,text,at,end){if(!row||row.domain||!Object.hasOwn(rules,row.term))return row;
 const before=text.slice(Math.max(0,at-100),at).split(/[.!?;\n]/).at(-1),after=text.slice(end,end+100).split(/[.!?;\n]/)[0];
 const hits=rules[row.term].filter(r=>r.cue.test(before+' '+after));return hits.length===1?{...row,gloss:hits[0].gloss,contextHint:'editorial-cue'}:row}
 return Object.freeze({suggest})
})();
