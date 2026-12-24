import React,{useEffect,useState} from 'react';
import {View,Text,ScrollView,TouchableOpacity,Alert,ActivityIndicator} from 'react-native';
import {supabase} from './supabase';
const money=n=>Number(n||0).toFixed(2);
export default function Transactions({onBack}){
 const [tab,T]=useState('purchase_bills'),[rows,R]=useState([]),[busy,B]=useState(false);
 async function load(t){T(t);R([]);B(true);const {data,error}=await supabase.from(t).select('*').limit(500);B(false);if(error)return Alert.alert('Load failed',error.message);R(data||[])}
 useEffect(()=>{load('purchase_bills')},[]);
 const button=(label,fn)=><TouchableOpacity onPress={fn} style={{backgroundColor:'#2456a6',padding:12,borderRadius:8,marginVertical:5}}><Text style={{color:'white',textAlign:'center'}}>{label}</Text></TouchableOpacity>;
 return <ScrollView style={{flex:1,backgroundColor:'#f4f6fa',padding:18}}><Text style={{fontSize:26,fontWeight:'bold'}}>Transactions</Text>{button('Back to dashboard',onBack)}{button('Purchase bills',()=>load('purchase_bills'))}{button('Payments',()=>load('payments'))}{button('Refresh',()=>load(tab))}{busy&&<ActivityIndicator/>}{!busy&&!rows.length&&<Text>No records found.</Text>}{rows.map(x=><View key={x.id} style={{backgroundColor:'white',padding:12,marginVertical:5,borderRadius:8}}><Text style={{fontWeight:'bold'}}>{tab==='purchase_bills'?x.bill_number:x.payment_type}</Text><Text>{tab==='purchase_bills'?x.bill_date:x.payment_date} · ₹{money(tab==='purchase_bills'?x.total_amount:x.amount)}</Text><Text>{tab==='purchase_bills'?x.status:x.payment_mode}</Text>{!!x.notes&&<Text>{x.notes}</Text>}</View>)}</ScrollView>
}