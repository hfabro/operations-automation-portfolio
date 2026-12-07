/* Independently invented internal quality-assurance reference case; not a calibration specification. */
(function(root,factory){const data=factory();if(typeof module==='object'&&module.exports)module.exports=data;else root.IndependentAssuranceFixture=data;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 return {
  asOf:'2026-10-20',
  master:{id:'QA-REF-27',title:'Quarterly reference-instrument verification',asset:'Differential-pressure test-bench indicator',frequency:'Quarterly',due:'2026-10-20',owner:'Quality Assurance',owners:['Quality Assurance','Metrology'],points:[100,350],tolerancePa:5,revision:1,kind:'Illustrative internal assurance control'},
  history:[
   {id:'QA-OCC-0261',due:'2026-04-20',status:'Complete',report:'QA-CMP-APR',completed:'2026-04-17'},
   {id:'QA-OCC-0272',due:'2026-07-20',status:'Complete',report:'QA-CMP-JUL',completed:'2026-07-17'}
  ],
  cases:{
   pass:{report:'QA-CMP-OCT-A',date:'2026-10-19',readings:[{reference:100,indicated:102},{reference:350,indicated:347}],note:''},
   exception:{report:'QA-CMP-OCT-B',date:'2026-10-19',readings:[{reference:100,indicated:102},{reference:350,indicated:362}],note:'Second reference comparison exceeds the illustrative tolerance; metrology review is required.'}
  }
 };
});