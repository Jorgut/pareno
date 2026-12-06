export interface LanguageSpan {start:number;end:number;text:string;protected:boolean;language:string|null;engine:string;reason:string;}
export function splitLanguages(text:string, options?:{francAll?:Function;protectedRanges?:number[][]}):LanguageSpan[];
