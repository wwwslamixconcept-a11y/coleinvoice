const ts=require('typescript'),fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const output=ts.transpileModule(fs.readFileSync('src/lib/calculations.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
const ctx={exports:{},crypto:require('node:crypto').webcrypto};vm.runInNewContext(output,ctx);const c=ctx.exports;
let tests=0;function test(x,y){assert.equal(x,y);tests++}const doc={items:[{quantity:3,unitPrice:0.1}],discount_type:'percentage',discount_value:0,tax_rate:0,shipping:0};
test(c.calculateTotal(doc).total,0.3);test(c.calculateTotal({...doc,discount_value:120}).total,0);test(c.calculateTotal({...doc,discount_value:-20}).total,0.3);test(c.calculateTotal({...doc,shipping:10}).total,10.3);test(c.calculateTotal({...doc,tax_rate:10}).total,0.33);test(c.calculateTotal({...doc,items:[{quantity:2,unitPrice:-10}]}).total,0);test(c.calculateTotal({...doc,discount_type:'fixed',discount_value:10}).total,0);test(c.formatCurrency(1000,'NGN'),'₦1,000.00');test(c.getInvoicePaymentState(500,0),'unpaid');test(c.getInvoicePaymentState(500,125),'partially_paid');test(c.getInvoicePaymentState(500,500),'paid');test(c.getInvoicePaymentState(500,600),'paid');test(c.calculateBalanceDue(500,125),375);
// New accounts start in USD; existing accounts retain the currency of their latest new document.
test(c.DEFAULT_DOCUMENT_CURRENCY,'USD');
test(c.CURRENCIES[0],'USD');
test(c.formatCurrency(1000,'USD'),'$1,000.00');
for(const kind of ['invoice','receipt','estimate']){
  test(c.createEmptyDocument(kind).currency,'USD');
  for(const currency of c.CURRENCIES) test(c.createEmptyDocument(kind,currency).currency,currency);
  for(const invalid of [null,'','XYZ',42]) test(c.createEmptyDocument(kind,invalid).currency,'USD');
}
console.log(`${tests} calculation assertions passed`);
