export function nextWeeklyRun(from=new Date()){
 const shanghai=new Date(from.getTime()+8*3600000);
 const weekday=shanghai.getUTCDay();
 const days=(1-weekday+7)%7;
 let target=Date.UTC(shanghai.getUTCFullYear(),shanghai.getUTCMonth(),shanghai.getUTCDate()+days,1,0,0);
 if(target<=from.getTime())target+=7*86400000;
 return new Date(target);
}
