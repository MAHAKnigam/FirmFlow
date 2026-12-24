import React,{useState,useEffect} from 'react';
import {View,Text,ScrollView,TouchableOpacity,TextInput,Alert,ActivityIndicator} from 'react-native';
import {supabase} from './supabase';
const money=n=>Number(n||0).toFixed(2);
const b={backgroundColor:'#2456a6',padding:12,borderRadius:8,marginVertical:5};
const card={backgroundColor:'white',padding:12,borderRadius:8,marginVertical:6};
function Btn({label,fn}){return <TouchableOpacity style={b} onPress={fn}><Text style={{color:'white',textAlign:'center'}}>{label}</Text></TouchableOpacity>}
export default function Accounts({onBack}){
 const [companies,C]=useState([]),[id,U]=useState(''),[entries,L]=useState([]),[busy,B]=useState(false),[search,S]=useState('');
 async function loadCompanies(){B(true);const {data,error}=await supabase.from('companies').select('id,company_name').order('company_name');B(false);if(error)return Alert.alert('Load failed',error.message);C(data||[])}
 useEffect(()=>{loadCompanies()},[]);
 async function open(c){U(c.id);L([]);B(true);const {data,error}=await supabase.from('company_ledger').select('*').eq('company_id',c.id).order('transaction_date');B(false);if(error)return Alert.alert('Ledger failed',error.message);L(data||[])}
 const debit=entries.reduce((a,x)=>a+Number(x.debit||0),0),credit=entries.reduce((a,x)=>a+Number(x.credit||0),0);
 return <ScrollView style={{flex:1,backgroundColor:'#f4f6fa',padding:18}}><Text style={{fontSize:26,fontWeight:'bold'}}>Company ledger</Text><Btn label={id?'Back to companies':'Back to dashboard'} fn={()=>id?(U(''),L([])):onBack()}/>{busy&&<ActivityIndicator/>}
 {!id?<><TextInput placeholder="Search company" value={search} onChangeText={S} style={{backgroundColor:'white',padding:12}}/>{companies.filter(c=>c.company_name.toLowerCase().includes(search.toLowerCase())).map(c=><Btn key={c.id} label={c.company_name} fn={()=>open(c)}/>)}</>:<>
 <Text style={{fontWeight:'bold'}}>{companies.find(c=>c.id===id)?.company_name}</Text>
 <View style={card}><Text>Debit: ₹{money(debit)}</Text><Text>Credit: ₹{money(credit)}</Text><Text>Net (debit − credit): ₹{money(debit-credit)}</Text></View>
 {entries.length===0&&!busy&&<Text>No ledger entries.</Text>}
 {entries.map((x,i)=><View key={i} style={card}><Text>{x.transaction_date} · {x.transaction_type}</Text><Text>{x.reference}</Text><Text>Debit ₹{money(x.debit)} · Credit ₹{money(x.credit)}</Text></View>)}</>}
 </ScrollView>
}