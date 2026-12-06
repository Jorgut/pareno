// Original editorial draft. Not externally validated or CEFR-rated.
export const DOMAIN_VERSION='0.4d-domain.1';
export const DOMAINS=Object.freeze(['architecture','hci','software-ai','business-finance','academic']);
const seeds={
 architecture:[
 ['circulation','流线','Movement routes connecting spaces within a building.'],
 ['section','剖面','A drawing showing a vertical cut through a building.'],
 ['setback','退界','Required or designed distance between a building and a site boundary.'],
 ['daylighting','自然采光','Designing an interior to receive useful natural light.'],
 ['building envelope','建筑围护结构','The physical boundary separating indoor and outdoor environments.'],
 ['material palette','材料组合','A selected group of materials and finishes for a design.'],
 ['wayfinding','导向设计','Spatial and graphic cues supporting navigation through a place.'],
 ['adaptive reuse','适应性再利用','Adapting an existing building for a different use.'],
 ['clearance','净空','Unobstructed distance or space needed for access or operation.'],
 ['fit-out','室内装配装修','Installing interior finishes, fixtures and systems for occupancy.']
 ],
 hci:[
 ['affordance','可供性','A possible action arising from the relationship between a person and an object or interface.'],
 ['signifier','示能线索','A perceivable cue indicating where or how an action is performed.'],
 ['cognitive load','认知负荷','Mental effort required to process information or complete a task.'],
 ['feedback','反馈','Information about the result or progress of an interaction.'],
 ['mental model','心智模型','A person's internal understanding of how a system works.'],
 ['usability','可用性','How effectively, efficiently and satisfactorily specified users achieve goals in context.'],
 ['accessibility','无障碍性','Designing so people with diverse abilities are able to access and use a system.'],
 ['information architecture','信息架构','Organization and labeling of information to support understanding and navigation.'],
 ['interaction flow','交互流程','The sequence of actions and system responses within an interaction.'],
 ['heuristic evaluation','启发式评估','Reviewing an interface against established usability principles.']
 ],
 'software-ai':[
 ['inference','推理','Running a trained model to produce an output from input data.'],
 ['model','模型','A computational representation learned or specified to perform a task.'],
 ['tokenization','词元化','Splitting input into units processed by a language system.'],
 ['embedding','嵌入表示','A numerical representation of an item in a vector space.'],
 ['latency','延迟','Elapsed time between a request or event and its response.'],
 ['regression test','回归测试','A test intended to detect unintended changes to existing behavior.'],
 ['schema','模式定义','A specification of the structure and constraints of data.'],
 ['retrieval','检索','Selecting relevant information from a collection for a query.'],
 ['idempotency','幂等性','A property where repeating an operation has the same intended effect as performing it once.'],
 ['data provenance','数据来源与沿革','Information about the origin and processing history of data.']
 ],
 'business-finance':[
 ['cash flow','现金流','Movement of cash into and out of an organization or account.'],
 ['gross margin','毛利率','Revenue minus cost of goods sold, expressed as a share of revenue.'],
 ['break-even point','盈亏平衡点','The activity level at which total revenue equals total cost.'],
 ['working capital','营运资本','Current assets minus current liabilities.'],
 ['customer acquisition cost','客户获取成本','Acquisition expenditure divided by the number of customers acquired for a defined period and scope.'],
 ['retention','留存','Continued participation or purchasing by an existing customer or user cohort.'],
 ['unit economics','单位经济模型','Revenue and cost relationships measured per defined business unit.'],
 ['runway','现金可维持时长','Estimated time before available cash is exhausted at an assumed net spending rate.'],
 ['opportunity cost','机会成本','Value of the best alternative forgone when choosing an option.'],
 ['discount rate','折现率','A rate used to express future amounts in present-value terms.']
 ],
 academic:[
 ['hypothesis','研究假设','A proposed explanation or prediction suitable for investigation.'],
 ['empirical','实证的','Based on observation or measurement rather than theory alone.'],
 ['methodology','方法论','The rationale and framework underlying research methods.'],
 ['validity','效度','The extent to which evidence supports an intended interpretation or conclusion.'],
 ['reliability','信度','Consistency of measurements or results under specified conditions.'],
 ['confounding variable','混杂变量','A variable associated with both an exposure and outcome that can distort their estimated relationship.'],
 ['literature review','文献综述','A structured examination and synthesis of existing research.'],
 ['section','章节','A distinct part of a written work organized around a topic.'],
 ['inference','推断','Drawing a conclusion from evidence or premises.'],
 ['replication','重复研究','Repeating a study or analysis to investigate whether its findings hold.']
 ]
};
const normalize=(s,locale)=>locale==='en'?s.normalize('NFC').trim().replace(/\s+/gu,' ').toLowerCase():s.normalize('NFC').trim();
const records=Object.freeze(Object.entries(seeds).flatMap(([domain,rows])=>rows.map(([term,gloss,definition])=>Object.freeze({
 id:domain+':'+term.replace(/ /g,'-'),domain,locale:'en',term,glossLocale:'zh-Hans',gloss,definition,
 source:'pareno-editorial-draft',version:DOMAIN_VERSION,reviewStatus:'unreviewed',license:'distribution-review-pending',grade:null
}))));
export function domainCatalog(){return DOMAINS.map(domain=>({domain,count:records.filter(r=>r.domain===domain).length,reviewStatus:'unreviewed'}))}
export function lookupDomain({term,locale='en',domain=null}={}){
 if(typeof term!=='string'||!term.trim()||term.length>256||!['en','zh-Hans'].includes(locale)||(domain!==null&&!DOMAINS.includes(domain)))throw Error('Invalid domain query');
 const key=normalize(term,locale);
 return records.filter(r=>(domain===null||r.domain===domain)&&normalize(locale==='en'?r.term:r.gloss,locale)===key).map(r=>({...r,matchedLocale:locale}));
}
