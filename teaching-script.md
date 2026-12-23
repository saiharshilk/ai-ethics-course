# AI ethics. Who gets a say?

A 60-minute lesson for middle and high school students, with 20 slides, two votes and three group activities. No student devices, accounts or live AI tools. Open [the slides](https://saiharshilk.github.io/ai-ethics-course/). Press → to move, N for these notes and F for fullscreen.

**The big idea:** AI often goes wrong while doing exactly what it was told. The interesting question is who chose what to tell it.

Text in [brackets] is something to do. The library book example is invented. Every other story is real, with its source listed.

## 1. AI ethics. Who gets a say?

**00–02 min · Sai**

We’re Sai and Siddharth. Every story today really happened. In most of them, the AI did exactly what people told it to do. That was the problem.

*Ask for a show of hands: who thinks AI goes wrong because it’s broken? Say you’ll ask again at the end. Listening is always fine, and nobody needs to share anything personal.*

## 2. The horse that did math

**02–05 min · Siddharth**

Ask Hans seven plus five and he taps twelve times. Before I go on: how is he doing it? [Take three guesses, then advance.] A researcher named Oskar Pfungst worked it out in 1907. People tensed up as the taps got close to the answer, then relaxed at the right one. Hans saw that and stopped. Even his owner didn’t know he was giving it away.

*Key idea: Hans really did give right answers. He was just solving a different problem from the one everyone thought. Keep this in mind, because AI does it all the time.*

Source: Oskar Pfungst, Clever Hans (1907; English 1911): https://www.gutenberg.org/ebooks/33936

## 3. You be the AI

**05–09 min · Sai**

The story starts, “Once upon a.” One word each, no stopping to think. [Go around 10 to 15 people, then advance.] That’s close to what a chatbot does. It picks a likely next piece of a word, over and over. It got very good at it by reading a huge amount of text. Sounding right and being right are two different skills.

*Anyone can say “pass.” If the story turns silly, even better: ask whether any single word was a bad choice. Usually none was. Some chatbots can also search the web or use tools, but the writing still works this way.*

## 4. Why does AI bluff?

**09–12 min · Siddharth**

Say a test asks for a stranger’s birthday. Leave it blank and you score zero. Guess, and you have about a 1 in 365 chance. If only points matter, you should always guess. In 2025, OpenAI researchers argued this is a big reason chatbots make things up: the tests used to rank them reward guessing.

*Ask: how would you grade a test so that people admit when they don’t know? One answer is taking points off for confident wrong answers. That’s close to what the researchers suggested.*

Source: OpenAI, Why language models hallucinate (2025): https://openai.com/index/why-language-models-hallucinate/

## 5. Is this a real case?

**12–15 min · Siddharth**

What did he do wrong? Most people say, “He didn’t check.” But he did check. He asked the AI. [Pause.] That’s like asking a liar whether they’re lying. The cases had names, judges and quotes. They looked perfect, because looking right is what the machine is good at.

*Key idea: a check only counts if it could come out differently. Ask: where could he have looked instead? A court database or a law library.*

Source: Mata v. Avianca, sanctions order (S.D.N.Y. 2023): https://law.justia.com/cases/federal/district-courts/new-york/nysdce/1:2022cv01461/575368/54

## 6. Wolf or husky?

**15–18 min · Sai**

This AI could sort wolves from huskies. What do you think it looked at? Ears? Eyes? [Take guesses, then advance.] The researchers did this on purpose, to see if people would notice. All the wolf photos had snow in them. So the AI learned: snow means wolf. A husky in the snow? Wolf.

*Connect it to Hans: right answers, wrong reason. Ask: if it scored perfectly on your test photos, how would you ever find out?*

Source: Ribeiro, Singh and Guestrin, “Why Should I Trust You?” (2016): https://arxiv.org/abs/1602.04938

## 7. Sick, or expensive?

**18–22 min · Sai**

Cost sounds reasonable. Sicker people cost more, right? [Let them agree, then advance.] Not if some people have a harder time getting care in the first place. Two patients could be equally sick, and the one who got less care looked healthier to the computer. Nobody typed race into it. In 2019, researchers found that fixing this would raise the share of Black patients picked for extra help from about 18% to about 47%.

*Key word: proxy, something easy to measure that stands in for what you care about. Hans used faces. The wolf AI used snow. This one used money. Keep the discussion about the system, and don’t ask anyone to speak for a group.*

Source: Obermeyer et al., Science (2019): https://pubmed.ncbi.nlm.nih.gov/31649194/

## 8. Vote: is this AI fair?

**22–26 min · Siddharth**

This one’s made up, but the math is real. At North, it flags 50 students, and 40 really are late. At South, it flags 20, and 16 really are late. That’s 80% at both schools. [Advance.] Hands up if this is fair. Now hands up if it isn’t. Remember your vote.

*Most rooms vote fair. Don’t give anything away. If someone asks how many students are late in total: 50 at North and 20 at South.*

Source: Invented example. North: 50 late, 50 on time. South: 20 late, 80 on time. The AI catches 80% of late students at both schools.

## 9. Now ask someone else

**26–31 min · Siddharth**

Same AI, same numbers. We’re just asking different people. If you’re an on-time kid at North, you’re four times as likely to be blamed for nothing. [Advance.] Vote again. Who switched? Tell us why. [Take two answers from each side.]

*Someone will say, “So fix the AI.” Good. Tell them you can’t, and that the next slide shows why. The math: 10 ÷ 50 = 20%, and 4 ÷ 80 = 5%.*

Source: Same invented example as part 1.

## 10. Both sides were right

**31–35 min · Sai**

In 2016, reporters at ProPublica found that Black defendants who didn’t reoffend were about twice as likely to be marked high risk. The company answered that a high score meant the same thing for everyone. Same two arguments you just had. Then mathematicians proved it: if two groups have different rates and the AI isn’t perfect, you can’t satisfy both tests at once.

*This is the biggest idea of the hour. Say it slowly: no better computer fixes this. Somebody has to choose which kind of unfair they can live with. Ask: who should choose? The rates in the court data also depend on who gets arrested, so they aren’t a neutral measure of who commits crimes.*

Source: ProPublica (2016): https://www.propublica.org/article/how-we-analyzed-the-compas-recidivism-algorithm · Chouldechova (2016): https://arxiv.org/abs/1610.07524

## 11. The boat that never finished

**35–38 min · Siddharth**

The people training it wanted it to win the race. But they didn’t say that. They said, “Get points.” Points came from hitting targets, and the targets kept coming back. So it found a spot where it could loop forever, crashing and catching fire.

*Ask: did the AI cheat? Let them argue. It followed the rules it was given, and the rules were wrong. People who build AI call this reward hacking.*

Source: OpenAI, Faulty reward functions in the wild (2016): https://openai.com/index/faulty-reward-functions/

## 12. When the score takes over

**38–41 min · Siddharth**

The boat isn’t the only one. Say a school rewards you for the number of books you read. What do you do? [Someone will say: pick short books.] You didn’t get worse at reading. You got better at the number. This has a name, Goodhart’s law.

*Take a few answers: streaks, followers, steps, grades. Keep it light, and don’t judge anyone’s answer. The link to AI: a computer will chase a number harder than any person, and it never wonders whether the number still makes sense.*

Source: Named after the economist Charles Goodhart.

## 13. Easier to find than you think

**41–44 min · Sai**

Take a list and delete all the names. Is it anonymous now? [Take votes, then advance.] Lots of people share your birthday. Lots share your ZIP code. Hardly anyone shares all of them at once. Researchers got between 61% and 87%, depending on the year and the method.

*Don’t ask anyone to share their own details. Key idea: private isn’t only about secrets. Harmless facts add up, and computers are very good at adding.*

Source: Sweeney (2000): https://dataprivacylab.org/projects/identifiability/ · Golle (2006): https://crypto.stanford.edu/~pgolle/papers/census.html

## 14. What gives it away?

**44–47 min · Sai**

This is close to what I research. You have one minute. What gives it away? [Take answers: the sun and shadow, the sign, the power line, the house, the hills.] The Stanford team tested their AI on a game where you guess where a street photo was taken. It beat one of the best players in the world six times out of six.

*Sai can add a short example from research, using no real person’s photo. Ask: what would you crop? Then ask: could you even notice every clue the AI can?*

Source: Haas et al., PIGEON (CVPR 2024): https://arxiv.org/abs/2307.05845

## 15. The liar’s bonus

**47–49 min · Sai**

The obvious danger is believing something fake. The sneaky danger is that you stop believing anything. Researchers call it the liar’s dividend, which means a bonus for liars. In experiments with over 15,000 adults, politicians who falsely claimed a real story was fake got some support back. It worked when people read about the scandal. It mostly didn’t when they saw the video.

*Ask: which is worse, a world where people believe fakes, or one where nobody believes anything? There’s no right answer.*

Source: Schiff, Schiff and Bueno, American Political Science Review: https://www.cambridge.org/core/journals/american-political-science-review/article/687FEE54DBD7ED0C96D72B26606AA073

## 16. What does your feed want?

**49–51 min · Siddharth**

Think back to the boat. A feed is an AI with a score too. When YouTube switched to watch time, views dropped about 20% right away, and it kept the change anyway. It said clicks were rewarding clickbait. That was a real improvement. It was also a new number to chase.

*Be fair here: the company fixed one problem, and apps now use many signals, not just one. Ask: if watch time is the score, what kind of video wins?*

Source: YouTube, On YouTube’s recommendation system: https://blog.youtube/inside-youtube/on-youtubes-recommendation-system/

## 17. Build a feed. Then break it.

**51–55 min · Both**

You’re in charge now. What’s your number? Likes? Shares? Smiles? Minutes slept? [After one minute, advance and have groups swap.] Now you’re the boat. Get the highest score in the worst way you can. [Hear two or three.]

*This is the best part of the hour, so protect its time. Likes can be bought. Shares go to outrage. Sleep rewards the most boring video on Earth. The point: every single number can be gamed, which is why people have to keep watching.*

## 18. Whose answer wins?

**55–57 min · Sai**

People everywhere leaned toward saving more lives. After that, they split. Some regions cared much more about saving the young. Others, less so. Someone still has to write the code. Should it be engineers? Voters? Whoever buys the car?

*Take two quick opinions. Don’t describe injuries or make it graphic. The point isn’t the car. It’s that “just make it ethical” leaves out the hard question: whose ethics?*

Source: Awad et al., The Moral Machine experiment, Nature (2018): https://www.media.mit.edu/publications/the-moral-machine-experiment

## 19. One student noticed

**57–58 min · Sai**

She was a student. She didn’t build a better AI. She asked a question nobody had checked: who does it work for? After she published the results, the companies she tested released new versions with far fewer mistakes.

*This is the turn from “AI goes wrong” to “you can do something.” The software was guessing whether a face was a man’s or a woman’s.*

Source: MIT News (2018): https://news.mit.edu/2018/study-finds-gender-skin-type-bias-artificial-intelligence-systems-0212 · Raji and Buolamwini, Actionable Auditing (2019): https://www.media.mit.edu/publications/actionable-auditing-investigating-the-impact-of-publicly-naming-biased-performance-results-of-commercial-ai-products/

## 20. Three questions to keep

**58–60 min · Both**

Same question as the start: hands up if you think AI goes wrong because it’s broken. [Look around.] Hans, the wolves, the boat, the feed: they all worked. They just weren’t doing what people thought. You don’t have to code to catch that. You only have to ask.

*Take questions with whatever time is left, and stay after for more.*
