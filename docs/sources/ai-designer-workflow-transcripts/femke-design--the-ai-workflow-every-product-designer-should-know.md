# The AI workflow every product designer should know

- **Channel:** femke.design
- **URL:** https://www.youtube.com/watch?v=50uvn-nKirY
- **Duration:** 13:30
- **Upload Date:** 2026-08-06
- **Word Count:** 2,769

---

## Transcript

This [music] is Interview Prep Pal. It's a tool I've been building to help designers practice for job interviews. Paste in a job description and it generates tailored questions. You answer them and it gives you feedback. It's not out yet. I've got a small group of folks on a waitlist. [music] But this moment right here, after submitting a response for feedback, the

goal of this moment is to give you helpful and tailored feedback to help you prepare for the real interview. It's reading your responses and currently giving you feedback around what worked, what to sharpen, and an actionable thing to try. But the design of this has been quietly bugging me for a little bit. If we take a look at it, you can see the answer that the user gave that's kind of

being faded out because it's really long. And then here is the actual moment where we're giving the feedback. And now it's all kind of very flat. It's very text-heavy. There's no visual hierarchy. There's like a card inside a card. There's nothing jumping out and telling you what is most important. And so I feel like this needs a bit of a redesign.

>> [music] >> So before we get into the redesign, I want to let you know that this video is sponsored by Mobbin. And this is part two of a three-part series within. In the last episode, I told you that the fix for AI output that feels generic is references, not more reasoning or prompting. This time we're actually going to use the Mobbin MCP to improve

the design of this moment in my own app using a similar workflow that I talked about. A quick reminder if you're a new here, Mobbin MCP connects your AI coding tool to a library of thousands of real shipped app screens. So instead of designing from a blank page, it's working from what's actually out there. The full setup walk-through is in episode one and it's linked up in the

corner if you need it. Now before I touch any code, I want to actually understand what helpful looks like in this kind of moment. Someone submits something and gets some feedback in return. So here's the plan. I want to benchmark a few products that already do this well and then go deeper on the actual craft behind those patterns and then turn those insights into an actual

set of decisions and a design plan. So, it's not just inspiration, but it's something that I can actually build from. So, I've jumped over to Claude Code now, which is the coding agent I like to use for building, and I'm going to paste in my prompt. Now, this prompt is basically setting up the agent to know that I want to redesign this screen, and asking them to use the

Mobbin MCP to show me how other web apps solve this kind of moment. So, I've asked it to pull from a few apps that I think has a similar kind of moment in their product experience, like Grammarly, Notion AI, and Otter AI. We'll see what the Mobbin MCP comes back with, and I'm also going to ask it to put the results side by side on a Wonder canvas. Now, Wonder is a tool I like to

use to kind of visually see the output from AI before I commit it into the final product and do a bit of design exploration. So, let's see what this prompt comes back with. Okay, we had a little bit of back and forth to kind of refine the output in Wonder, and we can take a look at our little report. And so, this is really helpful because now it's actually servicing some references

and kind of showing me the gaps that I have in my product. So, we can see we've got Grammarly, Notion AI, and Otter here. And some interesting things, Grammarly looks like it's kind of giving you an overall score, which I can see how that would be helpful if you're looking for feedback on something. And then it's also kind of tying feedback into a sort of specific moment in the

response you gave. And then Notion AI, it sounds like Notion is similarly giving feedback in the context of what's worked well and what could have been better. And it's also similarly, I think, highlighting the feedback by using quotation. So, we can kind of see that in the screenshot here, where it's grouping the feedback similarly and then giving a suggested revision. And then

lastly, Otter AI, it looks like similarly to Grammarly, it's kind of anchoring the feedback to particular timestamps, which makes sense in the context of Otter AI, and sounds like it's low on analysis, but high on follow-through. And they're kind of using a specific rubric for their feedback, which we're not really doing, or at least we're not surfacing in

Interview Prep Pal. So, you know, maybe there's a little bit of an opportunity there. It's giving us a bit of a overview of like where our experience sits in relation to these products, which is kind of helpful, right? So, I think this is particularly interesting. Everyone else is leading with some kind of orientation. We're not really doing that. And then I think the directiveness

is also something worth considering. Like, we don't provide currently any action to take. We just kind of give the user the feedback in the Interview Prep Pal tool, and then it's kind of up to the user to decide what direction to take or what to do next, and we could probably make that a slightly better experience. So, it's giving me some suggestions on some things I could

change. This is interesting. I think if I was like in a team working on this, I'd probably take this to my team for some discussion, for some feedback, some back and forth, like what do we think from this is really interesting that we should explore and consider a bit more. So, that prompt that I gave it was mostly focused on what these products are saying, the content, and kind of the

organization of the advice, but it didn't really tell me much about the information architecture, the visual hierarchy, or what's getting prioritized on the screen. And so, a genuinely good suggestion is still clunky if the layout is failing. So, before I touch anything in Claude code and make visual changes, I want to go a little bit deeper into the design itself. Okay, so here's the

second prompt I want to give it. So, we're now going to ask Claude to go deeper into UI and visual design using the Mobbin MCP. So, I want to know a little bit more detail, like what components are being used, um a bit more about the layout and the information architecture, the hierarchy, so how to actually display this kind of feedback. Okay, it's still slowly building out

this little report in Wonder, but I think while it's kind of building out the rest of these sections, it's already populated the first two, so we can go ahead and get started. And I really like this top section here. It's kind of given a reference to the component vocabulary and identified what's common versus uncommon and rare in terms of like UX patterns and visual design

moments. And so, looks like some common things are a side rail queue. I feel like this is pretty common in the products I've used as well where I've got the content I've submitted in the front and center and then a sort of persisted side rail where it's giving me feedback on what I've submitted. There's a few other interesting things in here. I think there's a bit of a caveat where

in my case with Interview Prep Pal, you are submitting content that you've either written yourself or spoken, but you're not looking to edit and refine exactly word for word, right? Cuz we're not trying to write a script here for our interviews. We're really trying to get feedback more broad, high-level overview of points that you've touched on or how you could maybe talk or

converse about a particular moment differently. But I think the patterns here are still really interesting. Our second section here is looks like it's going into some visual references for this. So, let's see. Okay, it looks like this is kind of diving deeper into how the feedback is displayed. So, in some cases here, it's like a side rail anchor. This is like an inline

situation. Sometimes there's a modal or you get a final report. I feel like my current design is this sort of final report style where underneath the content you've submitted, it's giving you that little what worked well, what didn't work well in a report style. But I'm kind of liking either a side rail or maybe a inline bubble. I don't know. We'll we'll have to kind of see where

that lands. So, the third section here, it seems to be kind of diving deeper into how the feedback is getting grouped and presented. I think this is the most interesting part of this section where it seems like it's suggesting three different ways we could give the feedback. So, either by the kind of defects, by a rhetorical bait, or by what you will do with it.

This fourth section feels a bit similar, I think, to our first section, just kind of grouped differently. We're kind of seeing here what is super common in terms of UX patterns or behavior, and then what is not very common. Okay, the last section, section five, is now starting to get specific into comparing our experience to the above. How our feedback screen performs in comparison

to what we're seeing from the references and the research we've done above. We don't have an aggregator or an index, we just open the expanded cards, there's those three kind of sections, they're already open, there's no orientation. Okay, I kind of would agree with this, there's no like visual hierarchy to that kind of feedback. Next is panel only,

we've got the transcript above, the critique below, nothing connecting them. I would agree, there is no anchoring between the feedback and the content the user submitted. Beat grouping has no queue, our three fields are grouped by rhetorical beat, which is right. So, it seems like we're kind of doing okay there. And then lastly, doubt is buried. Okay. Oh, interesting. I guess this is

kind of suggesting that maybe because of the sensitivity, it could be worth having a like, okay, thanks for the feedback, but I'm not going to take that on board, or like a way to kind of dismiss feedback they might not necessarily agree with. So, I've now got two different layers of research in front of me. I've got what kind of good feedback actually looks like and how

it's built and designed. So, it's time to kind of pull those together into something I can actually act on and not just be a pile of references. So, my third prompt here is going to be asking Claude to create a design plan for us to consider in Interview Prep Pal. I'm telling it to use the strongest references from my research and the outputs so far that we've gathered in

our little wonder report, and give us actual tailored suggestions for what we should do inside our product. So, now we have an actual plan. It's not just a vibe, but it's a set of recommendations based on the research that we've done. Now, I would still probably go away and refine this. I'm not going to default commit to all of these priority changes

that it suggests. I would definitely vet this with my team, and have a bit of a brainstorm, dive a little bit deeper into some of these, and maybe even test some of these in some UXR sessions before actually committing. But, it's given us a starting point. Let's just focus on the P0 recommendations, cuz the others I'm probably not going to commit to right now. So, the first suggestion

is to anchor every claim to a quote. The next one sounds like it was really trying to recommend adding like a feedback framework, which is worth considering, I think. And then, some sort of action, right? So, maybe it is to practice this again, or like rerun the question. Interesting. I would probably tweak some of this a little bit, and maybe have a bit more of a

conversation, setting a bit clearer some of my intentions, the STAR framework. But, for now, let's see if we can actually get some visual output from the research we've done. Okay, so we've got a loose plan. I'm now going to tell Claude to redesign the screen in Interview Prep Pal, just focusing on the P0 moments it recommended earlier only. And I'm going to ask it to kind of

create that variation in Wonder, and not actually commit it to the product yet, because I don't know. As a designer, I kind of like to see the visual output that I might be committing to before making the live changes. So, here is our design it came up with in Wonder. What I like about this updated design is that it's giving some structure to the feedback. So, it's using the STAR

framework, and I'm guessing I would be able to click on these little buttons as different sort of tabs, and it would rerender the content below based on that category of the framework we're exploring. So, in this case, it looks like this fake response passed the situation, task, and action, but it didn't pass the result. So, it didn't actually cover the result of what they

were talking about. And it dives deeper keeping our categories before of what worked, what to sharpen, and try this. That's maintained, but I now like that it's actually pulling the the direct quote from what the user gave and tying that feedback directly to that moment, which I do feel like it's a little bit more contextual, right? Rather than just

this kind of vague feedback. And it's really giving you detailed feedback on how to adjust or how to reframe what the user is trying to say. Now, few things I don't like though about the design is it's still showing this in like this giant card underneath the content. It's still got a card inside a card. The try this is still a box inside of here. And

I feel like this practice and copy line as actions might not really be that useful cuz again, I don't want to try and encourage people to like memorize a script. So, overall, I like the direction this is going in. I would probably still take some more time to refine this. I do feel like this is definitely getting closer to an improvement on what I had before because

the old one was kind of just a wall of text. There was no real structure. Every piece of feedback kind of read the same weight, and the feedback wasn't necessarily tied to something contextual in the response. So, the screen isn't necessarily done. I still need actual users going through mock interviews with it before I know if it's going to land. And I might also do a few more

iterations. But it's genuinely closer to something I'd ship than what I started with. And I got there by actually looking at what's already working instead of just guessing. That's really the whole value of the Mobin MCP for me at this point. It's not that it designs the screens for me, it's that it gives me somewhere real to start from instead of a blank page on a part of my own

product I'd been avoiding for weeks. If you're curious about Interview Prep Pal itself, it's not public yet, but I do have a wait list open if you want to be one of the first to try it. The [music] link is below. And the Mobin MCP is linked below, too, if you want to try this workflow on your own project. I'll see you in the next episode of this little series. Take care.

>> [music] >> Ooh.
