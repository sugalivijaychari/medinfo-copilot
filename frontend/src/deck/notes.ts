// What the presenter says on each slide. A slide shows one point and a diagram; the
// explanation behind it lives here and appears under the slide when notes are switched on
// (the N key). Written for someone with a computer science degree and no pharma background.
export const NOTES = {
  title: [
    "MedInfo Copilot answers questions about medicines using only the official FDA-approved document for each one, and shows the exact passage behind every claim.",
    "The picture is the whole idea: a numbered chip in the answer opens the label at the right page with the supporting lines highlighted.",
    "The pattern underneath is retrieval-augmented generation. What is specific to this field is what the assistant must refuse to answer and hand to people.",
  ],
  problem: [
    "Drug companies run a question line for doctors and patients, and it is regulated. Read each column downwards: what someone asks, the rule it falls under, and what the system must do.",
    "Off-label means a use the FDA has not approved. An adverse event is a side effect that a real person had; the company must record it even if it was mentioned in passing.",
    "A general chatbot fails all three, so the engineering problem is to make each rule hold by construction, not by hoping the model behaves.",
  ],
  label: [
    "A label is not the sticker on the bottle. It is the document the FDA approves for a medicine, also called the prescribing information, and it is the legal limit of what the company may claim.",
    "Every label has the same 17 numbered sections. That fixed structure is what lets software cut the text by topic and lets a citation name a section.",
    "Section 1 lists the approved uses, so it is what defines on-label and off-label. Sections 5 and 6 list the known risks, which a reported side effect is checked against.",
  ],
  behaviours: [
    "The product has four behaviours, chosen by the kind of message. A message can trigger more than one: a question that also mentions a side effect gets an answer and opens a case.",
    "The orange boxes are handed to people. The assistant never discusses an unapproved use and never decides what to do with a side effect; it opens a case and a person takes it from there.",
    "Every turn is written to an audit trail, so a reviewer can see afterwards exactly why the assistant said what it said.",
  ],
  architecture: [
    "There are three parts: a single-page app in the browser, one Python process, and the model's API. The Python process holds everything of ours: the access check, the pipeline, the search index and the database file.",
    "Retrieval-augmented generation means we search our own documents first and give the model only what was found, so it writes from the labels and not from memory.",
    "One process and one database file are deliberate. The whole library fits in memory, and every part removed is one less thing to explain or to break. Answers reach the browser as server-sent events, so each step and each word appears as it happens.",
  ],
  pipeline: [
    "Every question goes through the same five steps in the same order. This is a workflow, not an agent: the model never chooses whether to search or whether to open a case.",
    "The model is called twice, in steps 1 and 4. Steps 2, 3 and 5 are ordinary Python. The compliance decision sits in step 2, between the two model calls, where the model cannot skip it.",
    "Because the order is fixed in code, the behaviour is the same every time and each step can be tested on its own. The bottom row is what the browser receives, one event per step.",
  ],
  ingestion: [
    "Before any question can be answered, each label PDF is prepared once. The PDF reader returns every block of text with its page and its rectangle on that page.",
    "The parser recognises the 17 fixed headings and cuts passages of about 1,200 characters that never cross a section boundary, so a passage is always about one topic.",
    "Each passage keeps its spans: which characters came from which rectangle on which page. It is then indexed twice, once for exact words and once for meaning. The embedding model that produces the 384 numbers runs in our own code, with no outside service.",
  ],
  triage: [
    "Step 1 asks the model to fill in a fixed form, and the reply is validated against a schema. The prompt contains section 1 of every loaded label, which is how the model can tell that a use is not approved.",
    "Step 2 is plain Python. It reads three fields of the form and opens a case for each obligation: a Medical Information request, an adverse event case, or a quality complaint.",
    "This split is the main design decision. A rule that opens a case can be unit-tested and audited; a model that usually opens one cannot. Cases wait in a queue for a person and nothing is sent anywhere automatically.",
  ],
  search: [
    "Retrieval runs two searches over the same passages. Keyword search, BM25, scores exact words and is strong on drug names, doses and codes. Meaning search compares vectors, so it finds a passage that says the same thing in different words.",
    "Their scores are on different scales, so they are merged by rank alone: each passage scores 1 over 60 plus its rank in each list, added up. A passage that both searches found rises to the top. The top 8 go to the model.",
    "There is no vector database because the library is small: all the vectors fit in one matrix. The search sits behind one function, so a managed store can replace it when the library grows.",
  ],
  citations: [
    "Each retrieved passage is sent to the model as a citable document, its text untouched. The reply comes back in pieces, and each piece carries the character range of the passage it relies on. The API produces that range; the model does not type references, so it cannot cite text that is not there.",
    "The range is then looked up in the spans stored when the label was indexed, which gives a page and rectangles. That is how one click opens the PDF with the sentence highlighted.",
    "The example is real: characters 194 to 447 of a passage from section 2.1 of the Eliquis label, which fall in four rectangles on page 2.",
  ],
  access: [
    "Every question costs money at the model's API, so the product is not open to the public. A visitor proves their email with a six-digit code, and the owner approves each request from an email.",
    "Two details make the gate hard to misuse. Only keyed hashes of the code and the session token are stored, so a copy of the database reveals neither. And the approval link only shows a confirm page, so a mail scanner that follows links approves nobody.",
    "Access lasts 24 hours and 30 questions and is checked on the server for every route. A visitor's id leads every conversation id, which keeps one visitor's chats and cases out of another's view.",
  ],
  aws: [
    "CloudFront is the one public address. It serves the built interface from a private S3 bucket and passes anything under /api to a Lambda function, through a function URL that answers only requests CloudFront has signed.",
    "The function runs the API's container image only when a request arrives. Its tables are in Aurora DSQL, a serverless PostgreSQL-compatible database it signs in to with its IAM role, so there is no password. It keeps label PDFs in a second private bucket, pulls its image from ECR, reads two secrets from Parameter Store, sends email through SES and calls the model. Its role allows exactly that.",
    "Everything is defined in Terraform. Until December 2026 the API ran on one small EC2 server. The function was built beside it, checked on the live site, then given /api with one setting, and the server was removed. It had cost about $0.72 a day; at this traffic the function and the database stay within their free tiers.",
  ],
  quality: [
    "The rule for this project is that nothing may stand in for a real result. A missing key, a model refusal or a model that fails to load ends the turn with an error that says why.",
    "The tests need no network: the two model calls are replaced by a scripted stand-in, in tests only. The evaluation questions each name the section that should be retrieved and the facts the answer must contain, copied from the label.",
    "Every change is a pull request. Four checks run automatically, a person reviews and merges, one script releases, and the release ends by comparing the page being served with the page just built.",
  ],
  lessons: [
    "These are the failures worth telling, because none appeared on a laptop. Read each row left to right: what broke, why, and what changed.",
    "The memory failure was reproduced locally under a 1 GB limit before the fix was released. The CDN refusal led to a mode where the server answers directly, which later made a move with no downtime possible.",
    "The blank page came from a copy step that skips a file when its size is unchanged, and a rebuilt index page is the same size as the old one. The release script now checks the live page every time.",
  ],
  closing: [
    "The quickest way to understand it is to use it: request access, ask a dosing question and click a chip, ask about an unapproved use, then describe a side effect and open the Review queue.",
    "The limits are real. Tables are read as running text. The evaluation set is small. The database has no backup schedule yet. Submitting a case to Drug Safety is simulated.",
    "Real use would need a connection to a safety database, single sign-on, formal validation, and an evaluation set of hundreds of questions reviewed by clinicians.",
  ],
};
