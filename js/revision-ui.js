// Ordered feature initialization (classic scripts; shared lexical state).
const TRACKER_META_KEY = "apsc_upsc_tracker_meta_v1";

const PRE_SUBJECT_META = [
      { key: "i",   label: "Current Affairs",                        short: "Current Affairs" },
      { key: "ii",  label: "History and Indian National Movement",   short: "History & Culture" },
      { key: "iii", label: "Geography",                              short: "Geography" },
      { key: "iv",  label: "Polity and Governance",                  short: "Polity" },
      { key: "v",   label: "Economy and Social Development",         short: "Economy" },
      { key: "vi",  label: "Environment",                            short: "Environment" },
      { key: "vii", label: "General Science",                        short: "Science & Technology" },
      {key:"viii",label:"Aptitude & Reasoning",short:"Aptitude"},
    ];

const COLLECTION_META = {
      revise:   { key: "revise",   label: "Revise",   pillCls: "col-pill-revise",   desc: "Questions that require another revision or recall session", numColor: "#2d5a51" },
      critical: { key: "critical", label: "Critical", pillCls: "col-pill-critical", desc: "Important, difficult, high-value or easily forgotten questions", numColor: "#9a6400" },
      wrong:    { key: "wrong",    label: "Wrong",    pillCls: "col-pill-wrong",    desc: "Incorrect attempts and manually identified errors", numColor: "#a03535" },
    };

const MCQ_BY_ID = new Map();

PRELIMS_MCQS.forEach(m => { MCQ_BY_ID.set(m.id, m); });

let trackerMeta = loadTrackerMeta();
