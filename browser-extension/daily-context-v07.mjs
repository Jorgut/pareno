// Original editorial cue inventory, not independently reviewed sense definitions.
import {rankContext} from './shared/contextual-v04d.mjs';
/* context-inventory:start */
export const editorialContextSenses={
  "architecture": [
    {
      "gloss": "架构",
      "definitions": [
        "software system components architecture service database application modules interfaces"
      ]
    },
    {
      "gloss": "建筑学",
      "definitions": [
        "building design architecture architect construction facade structure materials"
      ]
    }
  ],
  "circulation": [
    {
      "gloss": "流线",
      "definitions": [
        "building pedestrian corridors circulation stairs visitors movement routes lobby floor"
      ]
    },
    {
      "gloss": "循环",
      "definitions": [
        "blood circulation heart vessels oxygen arteries cardiovascular"
      ]
    }
  ],
  "equity": [
    {
      "gloss": "股权",
      "definitions": [
        "shares shareholders ownership company capital investors investment valuation stake"
      ]
    },
    {
      "gloss": "公平",
      "definitions": [
        "fairness access equality inclusion equitable social opportunity barriers"
      ]
    }
  ],
  "deduction": [
    {
      "gloss": "演绎推理",
      "definitions": [
        "logic inference premises conclusion reasoning argument proof"
      ]
    },
    {
      "gloss": "扣除",
      "definitions": [
        "tax income expense taxable allowance payroll salary deductible"
      ]
    }
  ],
  "regression": [
    {
      "gloss": "回归",
      "definitions": [
        "statistics model prediction coefficient linear variables analysis regression"
      ]
    },
    {
      "gloss": "退化",
      "definitions": [
        "development decline deterioration loss abilities symptoms skills behavior"
      ]
    }
  ],
  "acquisition": [
    {
      "gloss": "获取",
      "definitions": [
        "users customers acquisition learning language skills marketing signups"
      ]
    },
    {
      "gloss": "收购",
      "definitions": [
        "company merger acquisition corporate takeover shares ownership deal purchase"
      ]
    }
  ],
  "friction": [
    {
      "gloss": "摩擦",
      "definitions": [
        "surface force resistance motion contact materials coefficient sliding"
      ]
    },
    {
      "gloss": "阻碍",
      "definitions": [
        "users interaction checkout friction workflow steps obstacles onboarding effort usability"
      ]
    }
  ]
};
/* context-inventory:end */
// Restrict evidence to the sentence fragment around the exact target offset.
// Never retain the passage itself in the result.
export function contextualEvidence(row,text,at,end){
 if(row?.source!=='editorial'||!Object.hasOwn(editorialContextSenses,row.term)||typeof text!=='string'||!Number.isInteger(at)||!Number.isInteger(end)||at<0||end<=at||end>text.length)return null;
 const candidates=editorialContextSenses[row.term];
 if(candidates.map(s=>s.gloss).join('；')!==row.gloss)return null;
 const before=text.slice(Math.max(0,at-240),at).split(/[.!?。！？\n]/u).at(-1)||'';
 const after=text.slice(end,end+240).split(/[.!?。！？\n]/u)[0]||'';
 const result=rankContext(candidates,before+' '+after,row.term);
 if(result.grade==='abstain')return {kind:'abstain'};
 const top=result.ranked[0];
 return {kind:'tentative',gloss:top.sense.gloss,evidence:top.evidence};
}
