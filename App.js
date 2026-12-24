import Transactions from './Transactions';
import Accounts from './Accounts';
import SalesInvoices from './SalesInvoices';
import React, {useEffect, useState} from 'react';
import {View, Text, TextInput, TouchableOpacity, ScrollView, SafeAreaView, Alert, StyleSheet, ActivityIndicator} from 'react-native';
import {supabase} from './supabase';

function Field({label, value, onChange, secret=false, numeric=false}) {
  return <View style={s.field}><Text style={s.label}>{label}</Text><TextInput style={s.input} value={String(value ?? '')} onChangeText={onChange} placeholder={label} secureTextEntry={secret} keyboardType={numeric?'numeric':'default'} autoCapitalize="none" /></View>;
}
function Button({title,onPress}) {
  return <TouchableOpacity style={s.button} onPress={onPress}><Text style={s.buttonText}>{title}</Text></TouchableOpacity>;
}
const companyFields=['company_name','gstin','pan','phone','email','address','city','state','pincode','payment_terms_days','notes'];
const productFields=['product_name','product_size','hsn_code','unit','gst_rate'];
const newCompany=()=>({company_name:'',gstin:'',pan:'',phone:'',email:'',address:'',city:'Indore',state:'Madhya Pradesh',pincode:'',payment_terms_days:'0',notes:'',is_customer:true,is_supplier:false});
const newProduct=()=>({product_name:'',product_size:'',hsn_code:'3923',unit:'PCS',gst_rate:'18'});
export default function App(){
 const [session,setSession]=useState(null),[loading,setLoading]=useState(true),[profile,setProfile]=useState(null);
 const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[screen,setScreen]=useState('home');
 const [rows,setRows]=useState([]),[search,setSearch]=useState(''),[form,setForm]=useState(null),[busy,setBusy]=useState(false);
 useEffect(()=>{let live=true;
  const profileFor=async user=>{if(!user){if(live)setProfile(null);return;} const {data,error}=await supabase.from('profiles').select('id,full_name,role').eq('id',user.id).maybeSingle(); if(live){setProfile(error?null:data);}};
  supabase.auth.getSession().then(({data,error})=>{if(!live)return; if(error)Alert.alert('Session',error.message);setSession(data.session);setLoading(false);profileFor(data.session?.user);});
  const {data}=supabase.auth.onAuthStateChange((_event,next)=>{if(!live)return;setSession(next);setTimeout(()=>{if(live)profileFor(next?.user);},0);});
  return()=>{live=false;data.subscription.unsubscribe();};
 },[]);
 const manage=profile?.role==='owner'||profile?.role==='accountant';
 async function login(){if(!email.trim()||!password)return Alert.alert('Required','Enter email and password.');setBusy(true);const {error}=await supabase.auth.signInWithPassword({email:email.trim(),password});setBusy(false);if(error)Alert.alert('Login failed',error.message);}
 async function logout(){const {error}=await supabase.auth.signOut();if(error)return Alert.alert('Logout failed',error.message);setScreen('home');setForm(null);setPassword('');}
 async function load(table){setBusy(true);const {data,error}=await supabase.from(table).select('*').order(table==='companies'?'company_name':'product_name');setBusy(false);if(error)return Alert.alert('Load failed',error.message);setRows(data||[]);}
 function open(table){setScreen(table);setForm(null);setSearch('');setRows([]);load(table);}
 function edit(row){setForm({...row});}
 function change(key,value){setForm(old=>({...old,[key]:value}));}
 async function save(){
  const company=screen==='companies', name=company?'company_name':'product_name';
  if(!String(form[name]||'').trim())return Alert.alert('Required','Enter a name.');
  if(company&&!form.is_customer&&!form.is_supplier)return Alert.alert('Required','Select customer or supplier.');
  const fields=company?companyFields:productFields,payload={};
  for(const k of fields){const v=String(form[k]??'').trim();payload[k]=v||null;}
  if(company){payload.is_customer=!!form.is_customer;payload.is_supplier=!!form.is_supplier;payload.payment_terms_days=Number(form.payment_terms_days||0);if(!Number.isInteger(payload.payment_terms_days)||payload.payment_terms_days<0)return Alert.alert('Invalid payment terms');}
  else {payload.gst_rate=Number(form.gst_rate);if(form.gst_rate==null||String(form.gst_rate).trim()===''||!Number.isFinite(payload.gst_rate)||payload.gst_rate<0||payload.gst_rate>100)return Alert.alert('Invalid GST rate');}
  setBusy(true);const q=supabase.from(screen);const {error}=form.id?await q.update(payload).eq('id',form.id):await q.insert(payload);setBusy(false);if(error)return Alert.alert('Save failed',error.message);setForm(null);load(screen);
 }
 if(loading)return <SafeAreaView style={s.page}><ActivityIndicator/></SafeAreaView>;
 if(!session)return <SafeAreaView style={s.page}><ScrollView keyboardShouldPersistTaps="handled"><Text style={s.title}>FirmFlow</Text><Text style={s.sub}>Mohit Plastic · Staff login</Text><Field label="Email" value={email} onChange={setEmail}/><Field label="Password" value={password} onChange={setPassword} secret/><Button title={busy?'Signing in...':'Login'} onPress={login}/><Text>Access is restricted to invited users.</Text></ScrollView></SafeAreaView>;
 if(screen==='transactions')return <Transactions onBack={()=>setScreen('home')}/>;
 if(screen==='accounts')return <Accounts onBack={()=>setScreen('home')}/>;
 if(screen==='invoices')return <SalesInvoices onBack={()=>setScreen('home')}/>;
 if(screen==='home')return <SafeAreaView style={s.page}><ScrollView><Text style={s.title}>FirmFlow</Text><Text style={s.sub}>Mohit Plastic</Text><Text>Welcome {profile?.full_name||session.user.email}</Text>{manage&&<Button title="Sales invoices" onPress={()=>setScreen('invoices')}/>}<Button title="Transactions" onPress={()=>setScreen('transactions')}/><Button title="Company ledger" onPress={()=>setScreen('accounts')}/><Button title="Companies" onPress={()=>open('companies')}/><Button title="Products" onPress={()=>open('products')}/><Button title="Sign out" onPress={logout}/></ScrollView></SafeAreaView>;
 const company=screen==='companies',fields=company?companyFields:productFields;
 return <SafeAreaView style={s.page}><ScrollView keyboardShouldPersistTaps="handled"><Text style={s.title}>{company?'Companies':'Products'}</Text><Button title="Back to dashboard" onPress={()=>{setScreen('home');setForm(null);}}/>
 {form?<><Text style={s.sub}>{form.id?'Edit':'Add'} {company?'company':'product'}</Text>{fields.map(k=><Field key={k} label={k.replace(/_/g,' ')} value={form[k]} onChange={v=>change(k,v)} numeric={k==='gst_rate'||k==='payment_terms_days'}/>)}{company&&<><Button title={'Customer: '+(form.is_customer?'Yes':'No')} onPress={()=>change('is_customer',!form.is_customer)}/><Button title={'Supplier: '+(form.is_supplier?'Yes':'No')} onPress={()=>change('is_supplier',!form.is_supplier)}/></>}<Button title={busy?'Saving...':'Save'} onPress={save}/><Button title="Cancel" onPress={()=>setForm(null)}/></>:<>
 <Field label="Search" value={search} onChange={setSearch}/>{manage&&<Button title={company?'Add company':'Add product'} onPress={()=>setForm(company?newCompany():newProduct())}/>}
 {busy&&<ActivityIndicator/>}
 {rows.filter(r=>JSON.stringify(r).toLowerCase().includes(search.toLowerCase())).map(r=><View key={r.id} style={s.card}><Text style={s.label}>{r.company_name||r.product_name}</Text><Text>{company?(r.gstin||'No GSTIN'):(r.product_size||'')+' · GST '+r.gst_rate+'%'}</Text>{manage&&<Button title="Edit" onPress={()=>edit(r)}/>}</View>)}</>}
 </ScrollView></SafeAreaView>;
}
const s=StyleSheet.create({page:{flex:1,backgroundColor:'#f4f6fa',padding:18},title:{fontSize:30,fontWeight:'bold',color:'#17345b',marginBottom:8},sub:{fontSize:18,color:'#456',marginBottom:14},field:{marginVertical:7},label:{fontWeight:'600',color:'#172b4d',marginBottom:4},input:{backgroundColor:'white',borderWidth:1,borderColor:'#cbd5e1',borderRadius:8,padding:12,color:'#172b4d'},button:{backgroundColor:'#2456a6',padding:13,borderRadius:8,marginVertical:6},buttonText:{color:'white',fontWeight:'600',textAlign:'center'},card:{backgroundColor:'white',padding:14,borderRadius:10,marginVertical:6}});
