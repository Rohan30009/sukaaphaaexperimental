// Existing application practice settings, not a statement of official exam rules.
(function(g){
 const modes={
  apsc_mode:{questionCount:100,durationSec:7200,assamTarget:33,marking:"apsc"},
  upsc_mode:{questionCount:100,durationSec:7200,assamTarget:0,marking:"upsc"},
  cds_mode:{questionCount:120,durationSec:7200,assamTarget:0,marking:"cds"}
 };
 const scoring={apsc:{positive:2,negative:0.5},upsc:{positive:2,negative:2/3},cds:{positive:100/120,negative:100/360},none:{positive:2,negative:0},raw:{positive:1,negative:0}};
 g.SukaphaExamConfig={modes,scoring,score:(marking,correct,wrong)=>{const r=scoring[marking]||scoring.raw;return correct*r.positive-wrong*r.negative;}};
})(window);
