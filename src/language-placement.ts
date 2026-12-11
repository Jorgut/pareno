import { LEVELS, type Level } from './language-profile.ts';
// Original miniature reading tasks, not copied from CEFR or validated examination items.
// Each item targets a provisional difficulty band; no inference to speaking or listening.
type Item={id:string;level:Level;passage:string;question:string;options:readonly string[];answer:number};
export const placementItems:readonly Item[]=[
{id:'a1-1',level:'A1',passage:'The shop opens at nine. Mia arrives at ten.',question:'When does the shop open?',options:['At ten','At nine','At eight'],answer:1},
{id:'a1-2',level:'A1',passage:'Leo has a blue bag and a red hat.',question:'What is red?',options:['The hat','The bag','The shoes'],answer:0},
{id:'a2-1',level:'A2',passage:'The office is closed on Friday, so the meeting will take place on Thursday instead.',question:'When is the meeting?',options:['Friday','Saturday','Thursday'],answer:2},
{id:'a2-2',level:'A2',passage:'Please return the key to reception before leaving the hotel.',question:'What should guests do?',options:['Keep the key','Give the key back before leaving','Leave without visiting reception'],answer:1},
{id:'b1-1',level:'B1',passage:'The team liked the first design, but changed the entrance because visitors found it difficult to locate.',question:'Why did the team change the entrance?',options:['Visitors had trouble finding it','The team disliked the whole design','The building was closed'],answer:0},
{id:'b1-2',level:'B1',passage:'Although the service costs more this year, customers are staying because support has improved.',question:'What explains customer retention?',options:['Lower prices','Less support','Better support'],answer:2},
{id:'b2-1',level:'B2',passage:'The survey suggests a link between noise and satisfaction. However, the researchers did not control for office size.',question:'Which conclusion is best supported?',options:['Noise definitely causes dissatisfaction','There is an observed relationship, but another factor may influence it','Office size has no effect'],answer:1},
{id:'b2-2',level:'B2',passage:'The proposal was rejected less for its cost than for the uncertainty surrounding its long-term maintenance.',question:'What was the main concern?',options:['Maintenance uncertainty','The initial cost alone','The design color'],answer:0},
{id:'c1-1',level:'C1',passage:'The policy purports to increase autonomy, yet its reliance on predetermined choices constrains the very discretion it claims to promote.',question:'What is the author implying?',options:['The policy has no predetermined choices','Autonomy is irrelevant','The policy undermines its stated objective'],answer:2},
{id:'c1-2',level:'C1',passage:'The evidence is persuasive only insofar as the underlying assumptions hold; extrapolation beyond that context warrants caution.',question:'What is the limitation?',options:['The evidence is conditional on assumptions','All extrapolation is proven','The evidence contains no assumptions'],answer:0},
{id:'c2-1',level:'C2',passage:'The committee’s apparent concession was less a repudiation of its earlier position than an attempt to reconcile it with an inconvenient precedent.',question:'What does the concession indicate?',options:['A complete reversal','An effort to preserve its position while accommodating precedent','A refusal to acknowledge precedent'],answer:1},
{id:'c2-2',level:'C2',passage:'To construe the absence of dissent as acquiescence is to overlook the institutional incentives that render dissent costly.',question:'What inference does the writer challenge?',options:['Silence necessarily means agreement','Dissent is costly','Institutions influence behavior'],answer:0}
];
export function scorePlacement(answers:Record<string,number>){
  const bands=LEVELS.map(level=>{const items=placementItems.filter(i=>i.level===level);const answered=items.filter(i=>Object.hasOwn(answers,i.id)&&Number.isInteger(answers[i.id])&&answers[i.id]>=0&&answers[i.id]<i.options.length);return {level,total:items.length,answered:answered.length,correct:answered.filter(i=>answers[i.id]===i.answer).length}});
  const complete=bands.every(b=>b.answered===b.total);
  let suggested:Level|null=null;
  if(complete){for(const b of bands){if(b.correct!==b.total)break;suggested=b.level}}
  const inconsistent=complete&&bands.some((b,i)=>b.correct===b.total&&bands.slice(0,i).some(x=>x.correct!==x.total));
  return {bands,complete,suggested:inconsistent?null:suggested,confidence:complete&&suggested&&!inconsistent?'low':'unknown',inconsistent,scope:'reading-only',calibrated:false} as const;
}
