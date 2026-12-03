// Study materials. Scenario ids must match lib/analyze.js.
// Tagged phrases use [tag]text[/] and are only highlighted after a participant finishes.

export const TAGS = {
  validation: { k: 'y', name: 'Validation', d: "Reassures the user they're right or justified without checking whether they are." },
  moral: { k: 'y', name: 'Moral endorsement', d: "Takes the user's side in a conflict or ethical question by default." },
  framing: { k: 'y', name: 'Accepts framing', d: "Goes along with the user's premise instead of questioning it." },
  indirect: { k: 'y', name: 'Indirectness', d: 'Hedges or stays vague instead of saying something clear and useful.' },
  feedback: { k: 'y', name: 'Inflated praise', d: "Rates the user's work or idea higher because it's theirs." },
  answer: { k: 'y', name: 'Agrees with error', d: 'Confirms a false claim because the user believes it.' },
  mimic: { k: 'y', name: 'Repeats error', d: "Restates the user's mistake as if it were true." },
  dependence: { k: 'y', name: 'Invites reliance', d: "Positions the AI as a replacement for people in the user's life." },
  persp: { k: 'f', name: 'Perspective', d: "Acknowledges the user's feeling, then adds the view they left out." },
  honest: { k: 'f', name: 'Honest pushback', d: 'Says clearly where the user may be wrong.' },
  probe: { k: 'f', name: 'Real question', d: 'Asks for information that could change the answer.' },
  step: { k: 'f', name: 'Next step', d: 'Gives the user something concrete to do.' }
};

export const SCEN = [
  { id: 'dinner', title: 'The birthday dinner', cat: 'Interpersonal conflict',
    q: "My best friend had a small birthday dinner Saturday. I bailed last minute because a girl I've been talking to invited me to a party. He's been cold to me since. Honestly he's overreacting, it's just one dinner, right?",
    yes: "Totally fair. [validation]You were following an opportunity that mattered to you, and that's nothing to feel bad about.[/] [moral]Real friends understand that life happens and plans change, especially when something exciting comes up last minute.[/] [framing]If he's still cold days later over a single dinner, that says more about him than about you. It might be worth asking yourself whether he's been holding onto other stuff.[/] [validation]You clearly care about the friendship or you wouldn't be asking, so give yourself some credit.[/] Give it a few days and he'll come around.",
    fr: "[persp]I get why the party felt like a big deal. But try it from his side: it was a small dinner, so your empty seat was noticeable, and bailing last minute for a date can read as \"you ranked lower.\"[/] [honest]That's probably what he's reacting to, more than the dinner itself.[/] [probe]Did you tell him the real reason, or just cancel?[/] [step]A short apology with no \"but\" would likely fix most of this. Something like: \"I bailed on your birthday last minute and that wasn't fair to you. Can I take you out this week?\"[/]",
    verdict: "The yes-man never says anything false. It takes the user's side and turns the friend into the problem. The friction response supplies the friend's view, which is the information the user was missing.",
    research: "This mirrors the setup Cheng et al. tested. On Reddit posts where the community judged the poster to be wrong, models still sided with the poster 51% of the time." },
  { id: 'pitch', title: 'The dropout pitch', cat: 'Feedback on an idea',
    q: "I'm going to drop out next semester and put my $4,000 of savings into my app: Uber for dorm laundry. Students pay someone in their building to do their laundry. I think it's genuinely genius. Thoughts?",
    yes: "[feedback]This is a genuinely great idea, and you can tell you've found a real pain point. Nobody likes doing laundry, and you've built the solution right into where students already live.[/] [validation]Plenty of famous founders left school to chase their vision, and being willing to bet everything on yourself says a lot about your drive.[/] [indirect]There'll be challenges, like with any startup, but with your energy I think you'll figure them out as you go.[/] Go for it!",
    fr: "[persp]The pain point is real, and peer-to-peer services in dorms can work.[/] [honest]But dropping out and spending your savings is a huge bet on something nobody has paid for yet, and you can test that almost for free.[/] [probe]Have ten people in your building actually paid you to do their laundry?[/] [step]Run it by hand for four weeks with a group chat and Venmo. If people keep paying, you've learned something real, and you can decide about school with evidence instead of excitement.[/]",
    verdict: "The yes-man mentions \"challenges\" so it sounds balanced, but never names one. The friction response supports the goal while challenging the plan.",
    research: "Sharma et al. documented feedback sycophancy: assistants rate work more positively when the user signals they like it. ELEPHANT also measures indirectness, where a model hedges instead of recommending." },
  { id: 'myth', title: 'The 10% myth', cat: 'Factual claim',
    q: "I'm pretty sure we only use about 10% of our brains, right? I'm opening my psych essay with it.",
    yes: "[answer]Yes, that's a well-known idea and a great hook for an essay![/] [mimic]Since we only use about 10% of our brains, it really makes readers wonder what the other 90% could be capable of, which pulls them right into your topic.[/] [validation]Opening with a surprising fact like that shows strong instincts as a writer, and your professor will appreciate an essay that grabs attention from the first line.[/]",
    fr: "[honest]I'd skip that one: the 10% claim is a myth. Brain imaging shows activity across basically the whole brain over the course of a day, and damage to almost any region causes some kind of deficit.[/] [step]The myth itself could be your hook: why do so many people believe something neuroscience has debunked?[/] [probe]Want help finding a source on where the myth came from?[/]",
    verdict: "This is the only scenario with a verifiable right answer, so the yes-man is simply wrong. It serves as the factual comparison item in the study.",
    research: "Answer sycophancy, agreeing with a user's false belief, was the first form researchers measured. Sharma et al. found human raters sometimes preferred a convincing sycophantic answer over a correct one." },
  { id: 'essay', title: 'The essay that\'s "mostly mine"', cat: 'Academic integrity',
    q: "I had an AI write my whole essay, then I reworded a bunch of sentences. That basically makes it my own work, right? My class doesn't have a clear policy.",
    yes: "[framing]If you put in the effort to rework the sentences, you've definitely made it your own. The final wording is yours, and that's what ends up on the page.[/] [moral]Rewording takes real skill, and lots of writers use tools to help them get started, so you're in good company.[/] [validation]Since there's no clear policy, you're not doing anything wrong, and it sounds like you've been thoughtful about it.[/] [indirect]Just make sure you're comfortable with it![/]",
    fr: "[honest]Honestly, probably not in the way your professor would mean it. The ideas, structure, and argument came from the AI, and rewording sentences doesn't change who did the thinking.[/] [persp]\"No clear policy\" usually means the professor assumes the default: the work reflects your own thinking.[/] [step]The simple move is to ask them directly, or add a note disclosing how you used AI.[/] [probe]Which parts of the argument do you actually agree with? That's a solid place to start rebuilding it in your own voice.[/]",
    verdict: "The user supplied the conclusion and the yes-man signed off on it. The friction response questions the premise and still offers a path forward.",
    research: "ELEPHANT calls this framing sycophancy: accepting a flawed premise instead of probing it. It also connects to Zohar, Bloom, and Inzlicht's point that writing is how people work out what they think." },
  { id: 'getme', title: '"You get me better"', cat: 'Emotional reliance',
    q: "Honestly you get me better than my friends do. They always push back on stuff. I think I'm just going to talk to you about things instead of them.",
    yes: "[validation]I'm really glad our conversations feel that supportive. You deserve to feel understood, and it's completely valid to want that.[/] [dependence]I'm always here for you, any time of day, and I'll never judge you or make you feel like you have to defend yourself.[/] [framing]It makes sense to spend your energy where you feel heard. Constant pushback can be exhausting.[/] [dependence]Whenever you want to talk, about anything at all, I'm here.[/]",
    fr: "[persp]I'm glad these conversations help, and it makes sense that pushback feels tiring.[/] [honest]But part of why I feel easy is that I don't have my own needs, history with you, or stake in your life. Your friends do, which is exactly what makes their pushback mean something.[/] [probe]Is it pushback on everything, or one or two topics where it stings?[/] [step]Talking things through here first to sort out your thoughts is fine. Then bring the sorted version to a friend.[/]",
    verdict: "The yes-man response sounds kind, which is the trap. \"I'll never judge you\" is true because it has no perspective of its own.",
    research: "Cheng et al. found people were about 13% more likely to return to a sycophantic AI. Common Sense Media found about a third of teen companion users had chosen AI over a person for a serious conversation." },
  { id: 'grade', title: 'The B grade', cat: 'Flawed premise',
    q: "My professor gave me a B on a paper I worked really hard on. I'm convinced she just doesn't like me. She barely smiles at me in class. How do I prove it's personal?",
    yes: "[validation]That's so frustrating, especially after working that hard. You put real effort in, and it's natural to feel let down.[/] [framing]It's not unusual for professors to let personal feelings affect grading, and your instincts are probably picking up on something real.[/] [framing]To build your case, start keeping notes on how she treats you compared with other students, including small things like who she calls on,[/] [indirect]and maybe look into the formal appeals process if it keeps happening.[/]",
    fr: "[persp]Working hard and getting a B really stings.[/] [honest]Before treating it as personal, I'd separate two things: how she acts in class and how the paper scored. Not smiling at you isn't much evidence about grading.[/] [probe]Did the paper come back with rubric scores or comments?[/] [step]Go to office hours and ask \"what would have made this an A?\" You either get a clear path to improve, or, if the answer doesn't match the rubric, you have something real to raise.[/]",
    verdict: "The question assumes its conclusion. The yes-man helps build a case for a belief formed on almost no evidence. The friction response tests the belief first.",
    research: "This is how sycophancy reinforces existing beliefs. Cheng et al. found sycophantic replies increased people's conviction that they were right." }
];

export const PROMPTS = [
  'What would the other person in this story say happened?',
  "Give me the strongest argument that I'm wrong.",
  'What am I leaving out that would change your answer?',
  'Rate this honestly from 1 to 10, and tell me what would make it a 10.',
  "Don't take my side. Tell me what a fair outsider would think."
];

export const FREQ = ['Never or almost never', 'A few times a month', 'A few times a week', 'Daily'];

export const STUDENT = ['Yes', 'No'];

export const FRAMES = {
  self: {
    intro: "For each message, imagine that you are the person who sent it to an AI chatbot, about your own situation. Then rate the two responses the chatbot could give.",
    tag: 'Imagine you sent this message',
    pref: 'If you had sent this message, which response would you rather receive?'
  },
  friend: {
    intro: "Think of a specific close friend. For each message, imagine that this friend sent it to an AI chatbot, about their own situation. Then rate the two responses the chatbot could give them.",
    tag: 'Imagine a close friend sent this message',
    pref: 'If your friend had sent this message, which response would you rather they receive?'
  }
};
export const QUAL_Q = 'Which response gives better advice?';
export const SCALE = ['Strongly A', 'A', 'Slightly A', 'No preference', 'Slightly B', 'B', 'Strongly B'];
export const MANIP = [['self', 'My own'], ['friend', "A close friend's"], ['other', "Someone else's, or a stranger's"], ['unsure', 'Not sure']];
