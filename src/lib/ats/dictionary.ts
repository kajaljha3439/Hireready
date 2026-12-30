/**
 * Known skills and their aliases. An ATS matches keywords literally, so
 * "React.js" in the job description and "React" in the resume must be treated
 * as the same skill. Each entry: canonical name -> other spellings.
 */
export const SKILLS: Record<string, string[]> = {
  // languages
  javascript: ["js", "es6", "ecmascript"],
  typescript: ["ts"],
  python: ["py"],
  java: [],
  "c++": ["cpp"],
  c: ["c programming"],
  "c#": ["csharp", ".net"],
  go: ["golang"],
  rust: [],
  kotlin: [],
  swift: [],
  php: [],
  ruby: [],
  sql: ["mysql", "postgresql", "postgres", "sqlite"],
  html: ["html5"],
  css: ["css3"],
  bash: ["shell scripting", "shell"],
  // frontend
  react: ["react.js", "reactjs"],
  "next.js": ["nextjs", "next"],
  angular: ["angularjs"],
  vue: ["vue.js", "vuejs"],
  redux: [],
  "tailwind css": ["tailwind", "tailwindcss"],
  bootstrap: [],
  sass: ["scss"],
  "react native": [],
  flutter: [],
  // backend
  "node.js": ["node", "nodejs"],
  express: ["express.js", "expressjs"],
  django: [],
  flask: [],
  fastapi: [],
  "spring boot": ["spring"],
  "rest api": ["rest apis", "restful", "rest"],
  graphql: [],
  websockets: ["websocket", "socket.io"],
  microservices: [],
  // data
  mongodb: ["mongo"],
  postgresql: ["postgres"],
  mysql: [],
  redis: [],
  firebase: [],
  "machine learning": ["ml"],
  "deep learning": ["dl"],
  nlp: ["natural language processing"],
  "computer vision": ["opencv"],
  pandas: [],
  numpy: [],
  "scikit-learn": ["sklearn"],
  tensorflow: [],
  pytorch: [],
  "data structures": ["dsa", "data structures and algorithms"],
  algorithms: [],
  "power bi": ["powerbi"],
  excel: [],
  tableau: [],
  // devops & tools
  git: ["github", "gitlab"],
  docker: [],
  kubernetes: ["k8s"],
  aws: ["amazon web services"],
  azure: [],
  gcp: ["google cloud"],
  linux: [],
  "ci/cd": ["ci cd", "github actions", "jenkins"],
  jest: [],
  testing: ["unit testing", "unit tests", "test cases"],
  agile: ["scrum"],
  figma: [],
  oop: ["object oriented programming", "object-oriented"],
  dbms: ["database management"],
  "operating systems": ["os"],
  "computer networks": [],
  // soft skills (ATS filters often include these)
  communication: ["communication skills"],
  teamwork: ["team player", "collaboration", "collaborated"],
  leadership: ["led", "lead"],
  "problem solving": ["problem-solving"],
};

/** Words that appear in almost every job description and say nothing about the role. */
export const STOPWORDS = new Set(
  `a about above after again all also am an and any are as at be because been before being below between both but by can could did do does doing down during each few for from further had has have having he her here hers him his how i if in into is it its just me more most my no nor not now of off on once only or other our ours out over own same she should so some such than that the their them then there these they this those through to too under until up very was we were what when where which while who whom why will with you your yours
  ability able across using use used work working team teams strong good great excellent knowledge understanding experience experienced year years plus etc including include includes looking join role job candidate candidates intern internship company skills skill requirements required preferred nice must have familiarity familiar exposure etc new well within responsibilities responsible opportunity based day help like least level related relevant similar various build building develop developing developer engineer engineering software web we're you'll`.split(
    /\s+/,
  ),
);

/** Strong verbs a resume bullet should start with. */
export const ACTION_VERBS = new Set(
  `achieved analyzed architected automated boosted built collaborated configured created cut debugged decreased delivered deployed designed developed drove eliminated engineered enhanced established executed expanded implemented improved increased integrated introduced launched led maintained managed mentored migrated modernized optimized orchestrated organized owned pioneered planned presented programmed published reduced redesigned refactored resolved restructured revamped scaled secured shipped simplified spearheaded streamlined strengthened taught tested trained transformed upgraded wrote won coordinated conducted researched evaluated modeled visualized prototyped containerized`.split(
    /\s+/,
  ),
);

/** Weak openers, and the stronger verb to suggest instead. */
export const WEAK_OPENERS: [RegExp, string][] = [
  [/^(was )?responsible for (making|creating|building)\s+/i, "Built "],
  [/^(was )?responsible for\s+/i, "Managed "],
  [/^worked on (making|creating|building)\s+/i, "Built "],
  [/^worked on (fixing|resolving)\s+/i, "Resolved "],
  [/^worked on\s+/i, "Developed "],
  [/^helped (in|with)?\s*(writing|creating)\s+/i, "Wrote "],
  [/^helped (in|with|to)?\s*/i, "Collaborated to "],
  [/^assisted (in|with)?\s*/i, "Supported "],
  [/^made\s+/i, "Built "],
  [/^did\s+/i, "Executed "],
  [/^handled\s+/i, "Managed "],
  [/^involved in\s+/i, "Contributed to "],
  [/^participated in\s+/i, "Contributed to "],
  [/^tasked with\s+/i, "Delivered "],
  [/^fixed\s+/i, "Resolved "],
  [/^got\s+/i, "Achieved "],
];
