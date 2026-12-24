import React,{useEffect,useState} from 'react';
import {View,Text,TextInput,TouchableOpacity,ScrollView,Alert,ActivityIndicator} from 'react-native';
import {supabase} from './supabase';
const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')};
const money=n=>Number(n||0).toFixed(2);
const btn={backgroundColor:'#2456a6',padding:12,borderRadius:8,marginVertical:5};
const card={backgroundColor:'white',padding:12,borderRadius:8,marginVertical:6};
function B({label,action}){return <TouchableOpacity style={btn} onPress={action}><Text style={{color:'white',textAlign:'center',fontWeight:'600'}}>{label}</Text></TouchableOpacity>}
function F({label,value,set,numeric=false}){return <View style={{marginVertical:5}}><Text>{label}</Text><TextInput style={{backgroundColor:'white',borderWidth:1,borderColor:'#cbd5e1',padding:10,borderRadius:6}} value={String(value??'')} onChangeText={set} keyboardType={numeric?'decimal-pad':'default'} autoCapitalize="none"/></View>}
export default function SalesInvoices({onBack}){
 const [customers,C]=useState([]),[products,P]=useState([]),[invoices,I]=useState([]),[firm,S]=useState(null);
 const [company,U]=useState(''),[date,D]=useState(today()),[due,Q]=useState(''),[notes,N]=useState(''),[items,L]=useState([]),[prices,T]=useState({}),[editing,E]=useState(false),[busy,Bu]=useState(false);
 async function load(){Bu(true);const rs=await Promise.all([supabase.from('companies').select('*').eq('is_customer',true),supabase.from('products').select('*').eq('is_active',true),supabase.from('sales_invoices').select('*').order('created_at',{ascending:false}),supabase.from('firm_settings').select('*').eq('is_primary',true).limit(1)]);Bu(false);const err=rs.find(x=>x.error);if(err)return Alert.alert('Load failed',err.error.message);C(rs[0].data||[]);P(rs[1].data||[]);I(rs[2].data||[]);S(rs[3].data?.[0]||null)}
 useEffect(()=>{load()},[]);
 async function choose(id){U(id);L([]);T({});const {data,error}=await supabase.from('company_product_prices').select('product_id,rate').eq('company_id',id);if(error)return Alert.alert('Prices',error.message);T(Object.fromEntries((data||[]).map(x=>[x.product_id,x.rate])))}
 function add(p){L(old=>[...old,{product_id:p.id,quantity:'1',rate:prices[p.id]==null?'':String(prices[p.id])}])}
 function change(i,k,v){L(old=>old.map((x,j)=>i===j?{...x,[k]:v}:x))}
 const cust=customers.find(c=>c.id===company);
 const same=!!cust?.state&&!!firm?.state&&cust.state.trim().toLowerCase()===firm.state.trim().toLowerCase();
 const totals=items.reduce((a,x)=>{const p=products.find(p=>p.id===x.product_id);const t=Math.round(Number(x.quantity)*Number(x.rate)*100)/100||0;const tax=Number(p?.gst_rate||0);const c=same?Math.round(t*tax/200*100)/100:0;const i=same?0:Math.round(t*tax/100*100)/100;return {t:a.t+t,c:a.c+c,i:a.i+i}}, {t:0,c:0,i:0});
 async function save(finalize){
  if(busy)return;
  if(!company||!date||!items.length||items.some(x=>!x.quantity||!x.rate||!Number.isFinite(Number(x.quantity))||Number(x.quantity)<=0||!Number.isFinite(Number(x.rate))||Number(x.rate)<0))return Alert.alert('Required','Select a customer and add valid quantities and rates.');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(date)||(due&&!/^\d{4}-\d{2}-\d{2}$/.test(due)))return Alert.alert('Dates','Use YYYY-MM-DD.');
  const run=async()=>{Bu(true);const {error}=await supabase.rpc('create_sales_invoice',{p_company_id:company,p_invoice_date:date,p_due_date:due||null,p_notes:notes,p_items:items,p_finalize:finalize});Bu(false);if(error)return Alert.alert('Save failed',error.message);E(false);U('');L([]);N('');Q('');D(today());await load();Alert.alert('Saved',finalize?'Invoice finalized.':'Draft saved.');};
  if(finalize)Alert.alert('Finalize invoice?','Finalized invoices receive an invoice number and cannot be edited here.',[{text:'Cancel',style:'cancel'},{text:'Finalize',onPress:run}]);else await run();
 }
 return <ScrollView keyboardShouldPersistTaps="handled" style={{flex:1,backgroundColor:'#f4f6fa',padding:18}}><Text style={{fontSize:26,fontWeight:'bold',color:'#17345b'}}>Sales invoices</Text>
 <B label={editing?'Back to invoices':'Back to dashboard'} action={()=>editing?E(false):onBack()}/>
 {busy&&<ActivityIndicator/>}
 {!editing?<><B label="New invoice" action={()=>{E(true);U('');L([]);N('');Q('');D(today())}}/><B label="Refresh" action={load}/>{invoices.map(x=><View key={x.id} style={card}><Text style={{fontWeight:'bold'}}>{x.invoice_number} · {x.status}</Text><Text>{customers.find(c=>c.id===x.company_id)?.company_name||'Customer'} · {x.invoice_date}</Text><Text>₹{money(x.total_amount)}</Text></View>)}</>:<>
 <Text style={{fontWeight:'bold'}}>Select customer</Text>{customers.map(c=><B key={c.id} label={(company===c.id?'✓ ':'')+c.company_name} action={()=>choose(c.id)}/>)}
 <F label="Invoice date (YYYY-MM-DD)" value={date} set={D}/><F label="Due date (optional, YYYY-MM-DD)" value={due} set={Q}/><F label="Notes" value={notes} set={N}/>
 {company&&<><Text style={{fontWeight:'bold'}}>Add product</Text>{products.map(p=><B key={p.id} label={p.product_name+' '+(p.product_size||'')+' +'} action={()=>add(p)}/>)}</>}
 {items.map((x,i)=><View key={i} style={card}><Text>{products.find(p=>p.id===x.product_id)?.product_name}</Text><F label="Quantity" numeric value={x.quantity} set={v=>change(i,'quantity',v)}/><F label="Rate excluding GST" numeric value={x.rate} set={v=>change(i,'rate',v)}/><B label="Remove" action={()=>L(old=>old.filter((_,j)=>i!==j))}/></View>)}
 <View style={card}><Text>Estimated taxable: ₹{money(totals.t)}</Text><Text>CGST: ₹{money(totals.c)}</Text><Text>SGST: ₹{money(totals.c)}</Text><Text>IGST: ₹{money(totals.i)}</Text><Text style={{fontWeight:'bold'}}>Total: ₹{money(totals.t+2*totals.c+totals.i)}</Text></View>
 <B label="Save draft" action={()=>save(false)}/><B label="Finalize invoice" action={()=>save(true)}/></>}
 </ScrollView>
}
