// Leader missions. Each one is a short story led by a mentor from js/cast.js.
// Question steps do not store their own sums or sentences. They name a skill
// id from js/skills.js, and the game draws a real question from that skill.
//
// How to add a mission:
// 1. Copy an object below. Use a new id made of lowercase letters and hyphens.
// 2. Set mentorId to a mentor in js/cast.js. Set virtue to that mentor's
//    value in lowercase (curiosity, kindness, courage, perseverance, honesty,
//    responsibility, teamwork).
// 3. Add 3 to 5 steps. At least one step is type "question". At least one
//    is type "reflect".
// 4. A question step needs skillId and a short lead. The lead is the story.
//    The question itself comes from the skill bank, so write the lead so it
//    still makes sense for every question in that skill.
// 5. A reflect step needs skillId (the skill the choice is about), lead,
//    prompt, and 2 to 4 choices. Do not mark a choice as correct. Each
//    choice needs its own debrief. Praise the effort of thinking. More than
//    one choice should be a good, kind way to act.
// 6. Set year to the earliest question-step year. Set sel to a CASEL
//    competency: self-awareness, self-management, social-awareness,
//    relationship-skills, or responsible-decision-making. Set family to the
//    Jubilee Centre grouping that fits best: intellectual, moral, civic, or
//    performance.
// 7. Keep the words warm, concrete, and respectful for children in the UAE
//    and in other countries. No slang. No praise that says a child is born
//    clever. Then run npm test.

export const missions = [
    {
        id: "noor-notice",
        mentorId: "noor",
        virtue: "curiosity",
        year: 1,
        sel: "self-awareness",
        family: "intellectual",
        title: "What do you notice?",
        blurb: "Noor finds something new in the classroom and looks closely.",
        steps: [
            {
                type: "question",
                skillId: "num-y1-take-away",
                lead: "Noor has stickers for the class jar. She looks closely so she can share them fairly.",
            },
            {
                type: "question",
                skillId: "lit-y1-question",
                lead: "A clear question helps Noor learn one more thing. Use what you know about question marks.",
            },
            {
                type: "question",
                skillId: "lit-y1-sentence",
                lead: "Noor writes about what she noticed. Use what you know about capital letters and full stops.",
            },
            {
                type: "reflect",
                skillId: "lit-y1-question",
                lead: "A new plant is on the window ledge. Nobody has named it yet.",
                prompt: "What do you do next?",
                choices: [
                    {
                        id: "look",
                        text: "Look closely, then ask one question.",
                        debrief: "You chose to look closely, then ask. Noticing comes first, and a question helps you learn more.",
                    },
                    {
                        id: "friend",
                        text: "Ask a friend to look with you.",
                        debrief: "You chose to look with a friend. Two people can notice more than one.",
                    },
                    {
                        id: "draw",
                        text: "Draw what you see, then ask later.",
                        debrief: "You chose to draw what you see. A drawing holds the details until you are ready to ask.",
                    },
                ],
            },
        ],
    },
    {
        id: "samir-share",
        mentorId: "samir",
        virtue: "kindness",
        year: 2,
        sel: "social-awareness",
        family: "moral",
        title: "Room for everyone",
        blurb: "Samir makes sure nobody is left out at break.",
        steps: [
            {
                type: "question",
                skillId: "num-y2-steps",
                lead: "Samir lines the chairs up in a pattern so nobody is left without a seat.",
            },
            {
                type: "question",
                skillId: "lit-y2-adjective",
                lead: "Samir looks for a kind describing word for a classmate's drawing.",
            },
            {
                type: "question",
                skillId: "lit-y2-conjunction",
                lead: "Samir joins two ideas so the class plan is clear.",
            },
            {
                type: "reflect",
                skillId: "lit-y2-adjective",
                lead: "There are two extra snacks at break. A classmate forgot theirs.",
                prompt: "What would you do?",
                choices: [
                    {
                        id: "split",
                        text: "Share one snack and keep one.",
                        debrief: "You chose to share one and keep one. You thought about both people.",
                    },
                    {
                        id: "offer",
                        text: "Offer both snacks.",
                        debrief: "You chose to offer both snacks. That is a generous plan.",
                    },
                    {
                        id: "ask",
                        text: "Ask the class what would feel fair.",
                        debrief: "You chose to ask the class. Listening helps the group find a fair plan.",
                    },
                ],
            },
        ],
    },
    {
        id: "amira-brave",
        mentorId: "amira",
        virtue: "courage",
        year: 3,
        sel: "self-management",
        family: "moral",
        title: "A brave next step",
        blurb: "Amira takes the next step, even when the work looks hard.",
        steps: [
            {
                type: "question",
                skillId: "num-y3-signs",
                lead: "The class shop label is missing its sign. Amira is willing to try.",
            },
            {
                type: "question",
                skillId: "lit-y3-speech",
                lead: "Amira writes down what a classmate said, and she wants the speech marks to be clear.",
            },
            {
                type: "question",
                skillId: "lit-y3-preposition",
                lead: "Amira tells the class where to look next.",
            },
            {
                type: "reflect",
                skillId: "lit-y3-speech",
                lead: "The next problem looks hard, and other people can see you try.",
                prompt: "What is a brave next step?",
                choices: [
                    {
                        id: "aloud",
                        text: "Try the first part out loud.",
                        debrief: "You chose to try the first part out loud. A brave try is a way of learning.",
                    },
                    {
                        id: "partner",
                        text: "Ask a partner to try with you.",
                        debrief: "You chose to try with a partner. Courage can be shared.",
                    },
                    {
                        id: "breath",
                        text: "Take a breath, then have a go.",
                        debrief: "You chose to breathe, then have a go. A pause can be part of a brave plan.",
                    },
                ],
            },
        ],
    },
    {
        id: "mateo-keep-going",
        mentorId: "mateo",
        virtue: "perseverance",
        year: 4,
        sel: "self-management",
        family: "performance",
        title: "Try another way",
        blurb: "Mateo stays with a big job and tries a new way when he is stuck.",
        steps: [
            {
                type: "question",
                skillId: "num-y4-share",
                lead: "The welcome cards are a big job. Mateo stays with the steps.",
            },
            {
                type: "question",
                skillId: "lit-y4-determiner",
                lead: "Mateo checks the small words in the instructions so the team can follow them.",
            },
            {
                type: "question",
                skillId: "lit-y4-pronoun",
                lead: "Mateo reads the note again so it is clear who each word points to.",
            },
            {
                type: "reflect",
                skillId: "num-y4-share",
                lead: "You are stuck on a problem.",
                prompt: "What helps you keep going?",
                choices: [
                    {
                        id: "new-step",
                        text: "Try a different first step.",
                        debrief: "You chose a different first step. Trying a new way is how perseverance grows.",
                    },
                    {
                        id: "break",
                        text: "Take a short break, then come back.",
                        debrief: "You chose a short break, then a return. Resting and coming back is still sticking with the job.",
                    },
                    {
                        id: "hint",
                        text: "Ask for a hint, then try again yourself.",
                        debrief: "You chose to ask for a hint, then try again yourself. Using a hint and having another go is a strong plan.",
                    },
                ],
            },
        ],
    },
    {
        id: "hana-truth",
        mentorId: "hana",
        virtue: "honesty",
        year: 5,
        sel: "responsible-decision-making",
        family: "moral",
        title: "Tell it kindly",
        blurb: "Hana checks a group answer and tells the truth about a mistake.",
        steps: [
            {
                type: "question",
                skillId: "num-y5-order",
                lead: "The group total looks neat. Hana checks the order of the steps before she agrees.",
            },
            {
                type: "question",
                skillId: "lit-y5-modal",
                lead: "Hana is not sure yet. She wants the words to tell the truth about what is possible.",
            },
            {
                type: "question",
                skillId: "lit-y5-comma",
                lead: "A comma can change what a sentence means. Hana wants the sentence to say what she really means.",
            },
            {
                type: "reflect",
                skillId: "lit-y5-modal",
                lead: "You spot a mistake in the group answer, and it came from your sum.",
                prompt: "What do you do?",
                choices: [
                    {
                        id: "tell",
                        text: "Tell the group now, in a kind voice.",
                        debrief: "You chose to tell the group now, kindly. Honesty can be gentle.",
                    },
                    {
                        id: "fix",
                        text: "Fix the number and say what changed.",
                        debrief: "You chose to fix the number and say what changed. The truth is clear, and so is the repair.",
                    },
                    {
                        id: "check",
                        text: "Ask the group to check that line together.",
                        debrief: "You chose to check the line together. Honesty can be a habit the whole group shares.",
                    },
                ],
            },
        ],
    },
    {
        id: "yusuf-plan",
        mentorId: "yusuf",
        virtue: "responsibility",
        year: 6,
        sel: "responsible-decision-making",
        family: "civic",
        title: "Finish the plan",
        blurb: "Yusuf plans the class garden and finishes what he promised.",
        steps: [
            {
                type: "question",
                skillId: "num-y6-fraction-of",
                lead: "Yusuf shares the seeds for the class garden. A fraction tells him how many go in the new bed.",
            },
            {
                type: "question",
                skillId: "num-y6-percent",
                lead: "Yusuf works out a percentage of the garden job that is already done.",
            },
            {
                type: "question",
                skillId: "lit-y6-colon",
                lead: "Yusuf writes the plan so the list of jobs is clear. Use what you know about colons.",
            },
            {
                type: "reflect",
                skillId: "num-y6-fraction-of",
                lead: "You promised to water the plants, and a game is about to start.",
                prompt: "What is a responsible plan?",
                choices: [
                    {
                        id: "first",
                        text: "Water the plants first, then join the game.",
                        debrief: "You chose to finish the watering before the game. You kept your promise.",
                    },
                    {
                        id: "help",
                        text: "Ask a friend to help you finish, then play together.",
                        debrief: "You chose to ask a friend to help you finish. The job gets done, and you still join in.",
                    },
                    {
                        id: "list",
                        text: "Write a short list so every pot is watered.",
                        debrief: "You chose a short list so every pot is watered. A plan helps you finish what you started.",
                    },
                ],
            },
        ],
    },
    {
        id: "priya-team",
        mentorId: "priya",
        virtue: "teamwork",
        year: 7,
        sel: "relationship-skills",
        family: "performance",
        title: "Build on a friend's idea",
        blurb: "Priya and her team plan a library display, and she listens first.",
        steps: [
            {
                type: "question",
                skillId: "num-y7-brackets",
                lead: "The team formula has brackets. Priya asks the group to do those first.",
            },
            {
                type: "question",
                skillId: "lit-y8-subjunctive",
                lead: "Priya writes a formal, polite sentence so everyone can join the plan.",
            },
            {
                type: "question",
                skillId: "num-y8-simplify-ratio",
                lead: "The jobs are shared as a ratio. A simpler ratio helps the team divide the work.",
            },
            {
                type: "question",
                skillId: "num-y8-percent-share",
                lead: "Priya checks what percentage of the display each share stands for.",
            },
            {
                type: "reflect",
                skillId: "lit-y8-subjunctive",
                lead: "The team is planning the library display.",
                prompt: "How do you help the plan?",
                choices: [
                    {
                        id: "listen",
                        text: "Listen first, then add to a friend's idea.",
                        debrief: "You chose to listen first, then add an idea. The plan can grow from what a friend already said.",
                    },
                    {
                        id: "jobs",
                        text: "Share the jobs so everyone has a part.",
                        debrief: "You chose to share the jobs. Everyone has a part, and the work is lighter.",
                    },
                    {
                        id: "turns",
                        text: "Check that each person has had a turn to speak.",
                        debrief: "You chose to check that each person spoke. Teamwork needs every voice.",
                    },
                ],
            },
        ],
    },
];
