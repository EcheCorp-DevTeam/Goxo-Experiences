// Splits "From 590 € for two" / "Desde 590 € para dos" into the words before the amount, the amount and the words after it,
// so the compact price box can set the amount larger. Texts without an amount ("Request a personalised quote") return null.
export function splitPrice(text:string){
 const match=String(text||'').match(/^(.*?)\s*((?:€\s*)?\d[\d.,]*(?:\s*€)?)\s*(.*)$/);
 return match?{before:match[1],amount:match[2],after:match[3]}:null;
}
