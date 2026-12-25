import type { RulesContent } from './types.ts';

export const rulesEn: RulesContent = {
  title: 'Rules of the game',
  intro: 'All the rules in one place. Tap a rule with a question mark to read the details.',
  contents: 'Contents',
  related: 'Related',
  checkedAt: 'These rules match the game as of {date}.',
  sections: {
    basics: { title: 'How the game works', short: 'How it works' },
    character: { title: 'Group and character', short: 'Character' },
    tasks: { title: 'Tasks', short: 'Tasks' },
    reservations: { title: 'Reserving for the next round', short: 'Reservations' },
    currentRound: { title: 'A task for the current round', short: 'Current round' },
    teams: { title: 'Pairs and group tasks', short: 'Pairs and groups' },
    auction: { title: 'Reward auction', short: 'Auction' },
    punishments: { title: 'Punishments', short: 'Punishments' },
    evaluation: { title: 'Round evaluation', short: 'Evaluation' },
    coins: { title: 'Coins', short: 'Coins' },
    visibility: { title: 'What is public and what is secret', short: 'Who sees what' },
    settings: { title: 'Group settings', short: 'Settings' },
  },
  rules: {
    goal: {
      summary:
        'You complete tasks, earn coins and spend them in an auction on rewards, or on punishments for the others.',
      detail: {
        title: 'What the game is about',
        blocks: [
          'KWEST is played by a group of people spending a few days together, on a trip or at a camp. Everyone plays as their own character. Completed tasks earn coins, failed ones cost a penalty. You spend the coins in an auction: on a reward for yourself, or on a punishment for someone else.',
          'Tasks, rewards and punishments all happen in the real world. The app keeps the rules, counts the coins and remembers who has what.',
        ],
      },
    },
    rounds: {
      summary:
        'The game runs in rounds. In each round you work on one task and line up your task for the next round.',
      detail: {
        title: 'Rounds',
        blocks: [
          'A round lasts from one evaluation to the next. Usually that is one day, but it is up to the organizer.',
          'During a round you:',
          [
            'do your task for the current round,',
            'reserve a task for the next round,',
            'bid on rewards in the auction.',
          ],
          'At the end of the round the organizer marks who completed their task. The app pays out the coins, settles the auction, hands out the tasks for the next round and starts a new round.',
        ],
      },
    },
    inbox: {
      summary:
        'At the top of the Board, “Waiting on you” lists what the game needs from you right now.',
      detail: {
        title: 'Waiting on you',
        blocks: [
          'At the top of the Board you find:',
          [
            'the results of the last round, until you accept them,',
            'pair invites waiting for your answer,',
            'invites you sent: until your partner answers, and then the answer,',
            'a reminder when you have no task for the current round or no reservation for the next one and that round already has open categories. If your partner left you without one, the reminder says why,',
            'polls you haven’t voted in yet,',
            'how the organizer decided on your proposal.',
          ],
          'The organizer also sees characters waiting for approval and the players’ proposals here.',
          'The number on the Board icon in the bottom bar tells you how many of these there are. An invite you sent that still waits doesn’t count. None of it pops up on its own. You settle the results with “Accept” on their page, an invite by answering it, the answer to your invite with “Hide”, and a reminder by doing what it asks or with “Hide” as well. Accepted results and a hidden decision on your proposal leave all your devices; other hidden reminders are remembered on each device separately.',
        ],
      },
    },
    polls: {
      summary: 'The organizer can run a poll on the Board. Every approved character votes once.',
      detail: {
        title: 'Polls',
        blocks: [
          'Polls sit on the Board under Current round. You vote in the poll’s details (tap the poll and choose “Show details”), where you also find the results. While the poll runs you can change your vote.',
          'A character votes, not a device. The organizer decides whether you pick one option or several, whether the poll is anonymous and whether voting has an end.',
          'You see the results once you have voted yourself, or when the poll is over. The organizer sees them all along, but in an anonymous poll not even they know who voted for what.',
          'Polls don’t move coins, and you can vote even while the round is locked. Finished polls are under the Earlier polls link.',
        ],
      },
    },
    joinGroup: {
      summary:
        'You join a group with a code from the organizer. The app remembers it and takes you straight in next time.',
      detail: {
        title: 'Joining a group',
        blocks: [
          'On the start screen, tap your group under Groups and enter the code. You only do this once, next time the app takes you straight in. You leave the group in Profile with “Leave the group”, and you can come back without the code.',
          'When the organizer changes the group code, every device is signed out of the group. The app tells you why, you enter the new code and your character is still yours.',
          'You become an organizer with a one-time invite from an organizer. Enter it instead of the code when you join the group, or inside the group after a long press on a screen heading. An invite is valid for 24 hours and works once.',
          'Tip: Install the app on your home screen before you join. On an iPhone the installed app keeps its own storage, separate from Safari. If you join in Safari and install afterwards, you have to enter the code and your character’s PIN again in the app.',
        ],
      },
    },
    newCharacter: {
      summary:
        'Create a character with a name and a four-digit PIN. You can play once the organizer approves it.',
      detail: {
        title: 'A new character',
        blocks: [
          'On the Players tab, tap +, enter a name and a PIN. Until the organizer approves the character, it waits greyed out under “Waiting for approval” and nobody can claim it. Once approved, it receives the starting coins.',
          'Remember your PIN. Without it you can’t reach your character from another device. You can change it in Profile if you know the current one. The organizer sets a new one if you forget it.',
        ],
      },
    },
    claimCharacter: {
      summary:
        'You claim your character with its PIN. One device holds one character, one character can be on several devices.',
      detail: {
        title: 'Your character',
        blocks: [
          'Tap your character on the Players tab and claim it by entering its PIN. You need the PIN only once, so nobody picks someone else’s character by mistake. Your device then remembers that you are signed in as this character.',
          [
            'Claiming a different character on a device releases the previous one.',
            'You can have your character on several devices at once, say your phone and a tablet.',
            'To disconnect, use “Disconnect the character from this device” in Profile or on its card.',
            'Profile shows how many devices the character is signed in on. More than you expected? The organizer can disconnect it from all of them and give it a new PIN.',
          ],
        ],
      },
    },
    taskCoins: {
      summary:
        'In every round you should have a task. A completed task earns coins, a failed one costs a penalty. So does a round without a task.',
      detail: {
        title: 'Coins for tasks',
        blocks: [
          'Every task has a difficulty (the bar along the right edge of its card, the harder the fuller) and a reward based on it. The easiest task pays 100 coins, the hardest 200. The task card shows what it pays.',
          [
            'A failed task costs the failed-task penalty. It is the same for everyone, whether the task was easy or hard.',
            'A round without a task costs the no-task penalty.',
          ],
          'The organizer decides at the evaluation who completed their task. Coins are added and taken away only then.',
        ],
      },
    },
    taskTypes: {
      summary: 'Tasks are for one player, for pairs, or for groups.',
      detail: {
        title: 'Task types',
        blocks: [
          [
            'Solo: you do the task on your own.',
            'Pairs (the “Pair” chip): exactly two players. You invite your partner yourself.',
            'Groups (the “Group” chip with the number of players, for example “Group (3–4)”): everyone signs up on their own and the group is put together at the evaluation.',
          ],
          'Every member of a pair or group who completes the task gets its full reward. The organizer judges each member separately.',
        ],
      },
    },
    categories: {
      summary: 'You can only take a task from a category the organizer has opened for that round.',
      detail: {
        title: 'Open categories',
        blocks: [
          'Tasks have categories (the tags on the card). The organizer opens categories separately for the current round and for the next round. Task types work as categories too: opening “Pairs” opens every pair task. A task is open when at least one of its categories, or its type, is open.',
          'At the evaluation, the next round’s categories become the new round’s categories. The offer for the round after stays empty until the organizer opens it again.',
          'Tip: The “Current round only” and “Next round only” filters show what you can take right now.',
        ],
      },
    },
    onceOnly: {
      summary: 'You do each task at most once in the whole game, even one you failed.',
      detail: {
        title: 'Each task only once',
        blocks: [
          'You can’t reserve or take a task you have already done, whether you completed it or not. The app says “You have already had this task.” You also can’t reserve the task you hold right now. Other players can still do it.',
          'Nobody can invite you into a pair for a task you have already done. A task you switched away from during a round doesn’t count, because you never did it.',
        ],
      },
    },
    proposals: {
      summary:
        'You can propose a new task or reward to the organizer. Up to three of your proposals can wait at a time.',
      detail: {
        title: 'Proposals',
        blocks: [
          'On the Tasks or Rewards tab, tap the light bulb next to the heading and describe your idea. A task’s coins follow its difficulty, while for a reward you suggest the price. Only you and the organizers see the proposal.',
          'Until the organizer decides, it waits under “My proposals” and you can withdraw it. Three can wait at once, and you send the next one once the organizer has dealt with one.',
          'The organizer may edit the proposal and approve it, or turn it down with a reason. You see the decision on the Board under “Waiting on you”. An approved task or reward is then in the game for everyone, and tapping its card shows whose idea it was.',
          'If the organizer sets it up, you get coins for an approved proposal. They show in your history and count as earned.',
        ],
      },
    },
    reserve: {
      summary:
        'You reserve your task for the next round. You can hold only one reservation, a new one replaces the old.',
      detail: {
        title: 'Reservations',
        blocks: [
          'Open a task and tap “Reserve for the next round”. Until the round is locked you can cancel your reservation or swap it for another. Your Profile shows your reservation. An accepted pair invite counts as your reservation too.',
          'A reservation doesn’t guarantee the task yet. That is decided at the evaluation.',
          'Reservations are secret. The others only see that you have one (“Has a reservation”) and, on the task, the number of interested players (“Wanted (2)”). A pair counts as one. Everyone sees who got the task once the round is evaluated.',
        ],
      },
    },
    poorerRule: {
      summary: 'When several players want the same task, the poorer one gets it.',
      detail: {
        title: 'The poorer-player rule',
        blocks: [
          'When several players reserve the same task for the next round, it goes to the one with fewer coins. The game helps those who haven’t done so well so far.',
          'What counts is the balance after the whole evaluation, already including the coins for the task of the round that is ending and after paying for rewards won in the auction.',
          {
            example:
              'Example: After settlement Adam has 200 coins and Bára 250. Bára then pays 100 in the auction and is left with 150. Bára gets the task.',
          },
          'A pair counts with the balance of its poorer member. For a group task the places go to the poorest of those who signed up.',
          'With equal balances, the earlier reservation wins. For a pair, the time the initiator reserved it counts. Cancelling and reserving again gets you a new time.',
        ],
      },
    },
    noTask: {
      summary:
        'If your reservation doesn’t work out, you are left without a task. Take a free task for the current round instead.',
      detail: {
        title: 'When it doesn’t work out',
        blocks: [
          'Whoever doesn’t get a task at the evaluation starts the new round with the “No task” chip. That happens when they lose to a poorer player, when their pair or group doesn’t come together, when an organizer deleted the reserved task or the partner’s character meanwhile, or when they reserved nothing. The round results tell you why.',
          'No replacement task is handed out automatically. Take a free task from the categories open for the current round. Whoever still has no task at the evaluation pays the no-task penalty.',
        ],
      },
    },
    takeNow: {
      summary:
        'You can take a free task straight away for the current round. First come, first served.',
      detail: {
        title: 'Take for the current round',
        blocks: [
          'On a task, tap “Take for the current round”. It works only for tasks from categories open for the current round that nobody has taken this round yet. If two of you tap at once, only one gets it.',
          [
            'A solo task is yours right away.',
            'A pair starts with an invite, and you both get the task once your partner accepts. While the invite waits, the task is taken for everyone else. If your partner declines, the task becomes free again.',
            'A group task can’t be taken for the current round, only reserved.',
          ],
        ],
      },
    },
    switchTask: {
      summary:
        'You can swap your task in the current round for another free one, if the organizer allows it.',
      detail: {
        title: 'Swapping a task',
        blocks: [
          'Open another free task and tap “Switch to this”, or for a pair task “Take for the current round” and invite a partner. Your original task becomes free for the others and doesn’t count as used.',
          'The organizer can turn swapping off. A player who already has a task then can’t swap it, and can’t start or accept a pair for the current round either. A player without a task can always take one.',
          'Careful: leaving a pair task takes it from your partner too.',
        ],
      },
    },
    pairInvite: {
      summary: 'You start a pair with an invite. It counts once your partner accepts.',
      detail: {
        title: 'Pair invites',
        blocks: [
          'On a pair task, pick a partner and tap “Reserve for the next round” or “Take for the current round”. The invite waits for your partner in “Waiting on you” with “Accept” and “Decline”. You see it there too, first with “Waiting for an answer” and then with the answer. An answer can’t be taken back.',
          'An invite you sent is on your card in Profile together with your partner’s answer. Your partner sees it there once they accept.',
          [
            'You can receive several invites but accept only one for each round. Accepting another cancels the earlier one, for both of you.',
            'Accepting an invite for the next round cancels your own reservation.',
            'An invite for the next round that your partner hasn’t accepted by the evaluation lapses. Then neither of you gets the task.',
          ],
        ],
      },
    },
    pairTogether: {
      summary: 'A pair is done together or not at all. Whoever backs out cancels it for both.',
      detail: {
        title: 'Together or not at all',
        blocks: [
          'A pair is cancelled for both of you when either of you:',
          [
            'taps “Cancel for both” or cancels the reservation,',
            'reserves another task,',
            'accepts another pair,',
            'switches to another task in the current round.',
          ],
          'The app warns you before you confirm it, but accepting another invite cancels the pair without a warning. “Waiting on you” then tells your partner why they have no task or reservation.',
          'You call off a pair for the current round on your card in Profile with “Cancel for both”, unless the organizer has turned task swapping off. None of this applies to group tasks: when one player leaves, the others keep the task.',
        ],
      },
    },
    groupTasks: {
      summary:
        'Everyone signs up for a group task on their own. The group forms at the evaluation if enough people come together.',
      detail: {
        title: 'Group tasks',
        blocks: [
          'A group task has a range of players, say 3 to 4. Everyone reserves it on their own, and the task card shows how many others have signed up so far.',
          'If fewer than the minimum turn up at the evaluation, the group lapses and nobody gets the task. If there are more than the maximum, the poorest get the places and the rest are left without a task.',
          {
            example:
              'Example: Five people with 120, 90, 300, 90 and 200 coins reserve a task for 3 to 4 players. The ones with 90, 90, 120 and 200 get it. The player with 300 is left without a task.',
          },
        ],
      },
    },
    blindAuction: {
      summary:
        'Rewards are auctioned blind. You bid at least the starting price and the highest bid wins.',
      detail: {
        title: 'Blind auction',
        blocks: [
          'The price on a reward card is the starting price, the lowest possible bid. You can bid more to improve your chances. Until the evaluation nobody but the organizers sees who bid how much, a reward only shows the number of bidders. Afterwards the round results tell you who won the reward and for how much.',
          'Until the round is locked you can change or withdraw your bid. Your Profile lists your bids.',
          'With equal bids, the earlier one wins. Changing a bid moves its time to the moment of the change.',
        ],
      },
    },
    paying: {
      summary:
        'You pay only at the evaluation, and only if you win. If you can’t afford your bid, the reward goes to the next bidder.',
      detail: {
        title: 'Paying',
        blocks: [
          'A bid doesn’t hold any coins. A losing bid costs you nothing. You may even bid more than you have right now, for example when you expect your task in this round to earn the difference. The winner pays their full bid.',
          'At the evaluation, though, what counts is your balance after the tasks are settled, minus any rewards you have already won at the same evaluation. If you can’t afford your bid, the reward goes to the next highest bid. If nobody can afford it, it stays unsold. Rewards are settled one after another in a fixed order.',
        ],
      },
    },
    rewardLimit: {
      summary:
        'You can bid on a limited number of rewards at a time, and you can’t win more than that in one round.',
      detail: {
        title: 'Reward limit',
        blocks: [
          'The organizer sets the limit. Once you reach it, you can’t place another bid until you withdraw one.',
          'The limit applies to wins as well. If you would win more rewards than allowed, the extra ones go to the next highest bid. All forms count, rewards and punishments alike.',
        ],
      },
    },
    rewardWon: {
      summary: 'A reward you win applies in the next round. It happens outside the app.',
      detail: {
        title: 'A reward you won',
        blocks: [
          'After the evaluation everyone sees who won what on the Board under “Who won what”. The winner’s card shows “Has a reward” and the target of a punishment for someone gets the “Targeted” chip. The cards keep it until the next evaluation, and the winner keeps the reward in their transaction history too.',
          'The organizers take care of the reward or punishment itself. The app only records who won what.',
        ],
      },
    },
    rewardForms: {
      summary:
        'Rewards come in three forms: a reward for you, a punishment for someone, and a punishment for everyone.',
      detail: {
        title: 'Reward forms',
        blocks: [
          [
            'Reward: a perk for you.',
            'Punish someone: hits the players you pick.',
            'Punish everyone: hits everyone except you.',
          ],
          'All forms are auctioned the same way.',
        ],
      },
    },
    pickTargets: {
      summary:
        'For a punishment for someone, you pick the targets when you bid. You can’t pick yourself.',
      detail: {
        title: 'Picking targets',
        blocks: [
          'The reward says how many targets to pick, for example 1 to 2. You can change the targets together with your bid until the round is locked. The final targets are decided at the evaluation, so they may differ from your picks. The round results show whom the punishment finally lands on.',
        ],
      },
    },
    targetLimit: {
      summary:
        'A player can be a target only a limited number of times per round. A player who is full is struck through in the list.',
      detail: {
        title: 'Target limit',
        blocks: [
          'The organizer sets the limit. It doesn’t apply to a punishment for everyone.',
          'When as many bids aim at a player as the limit allows, new bids can’t pick them. They become free as soon as one of those bids changes its target or is withdrawn. A bid that already has them keeps them.',
          'At the evaluation the limit is checked again, starting from the highest winning bid. If a winner is a target short because of it, one is filled in from the players targeted least.',
        ],
      },
    },
    lockedRound: {
      summary:
        'Once the organizer locks the round, tasks, reservations, invites and bids can’t be changed.',
      detail: {
        title: 'A locked round',
        blocks: [
          'The organizer locks the round when they start evaluating it, and it stays locked only until the evaluation is done. Meanwhile nobody can take or change tasks, reserve, cancel reservations, answer invites, bid or withdraw bids. Polls stay open. The round stays exactly as the organizer evaluates it.',
        ],
      },
    },
    evaluationOrder: {
      summary:
        'The evaluation runs in a fixed order: tasks are settled, then the auction, then reservations are handed out.',
      detail: {
        title: 'How the evaluation works',
        blocks: [
          {
            steps: [
              'Settlement: the organizer marks who completed their task. A completed task pays its reward, an unmarked one costs the failed-task penalty. Players without a task pay the no-task penalty.',
              'Auction: each reward goes to the highest bid that can afford it, paid from the balance after settlement.',
              'Reservations: tasks for the next round are handed out by the poorer-player rule, using the balances after settlement and the auction.',
              'New round: reservations become tasks and won rewards take effect.',
            ],
          },
        ],
      },
    },
    roundResults: {
      summary:
        'After the evaluation the round results wait for you on the Board in “Waiting on you”: how your task, reservation and bids turned out.',
      detail: {
        title: 'Round results',
        blocks: [
          'After the evaluation a card with the results appears on the Board in “Waiting on you”. “Show” tells you how your task, your reservation for the next round and each bid turned out, whether someone’s punishment hits you and how your balance changed. If your reservation didn’t work out, it also tells you why. The card waits there until you accept the results.',
          'If you lose an auction, you see who won the reward and for how much. If you win, you don’t learn who else bid. Tasks work the same way: whoever gets a task only learns how many others wanted it.',
        ],
      },
    },
    newRound: {
      summary:
        'After the evaluation a new round starts. Reservations become tasks and won rewards take effect.',
      detail: {
        title: 'A new round',
        blocks: [
          [
            'Whoever won their reservation has a task for the new round, for pairs and groups with the partners’ names.',
            'Whoever didn’t has “No task” and can take a free task.',
            'The next round’s categories become the new round’s categories. The organizer opens the next round’s offer again.',
            'Reservations and bids are deleted, for the next round you reserve and bid again.',
            'Rewards and targets from the previous round disappear from the cards. The winner keeps the reward in their transaction history.',
          ],
        ],
      },
    },
    profile: {
      summary:
        'Your Profile shows your stats and transaction history. Only you and the organizers can see them, unless the organizer turns on public profiles.',
      detail: {
        title: 'Profile',
        blocks: [
          [
            'Your card: what you have in the current round, what you have lined up for the next one, and your bids.',
            'Stats: tasks completed, rewards won, coins earned and spent. Earned counts coins for completed tasks and approved proposals, spent only coins for won rewards.',
            'Transaction history: every change of your coins with the balance after it.',
            'Public profiles: when the organizer turns them on, “Show more” under Statistics shows the best players, and in the full history you can pick any player.',
          ],
        ],
      },
    },
    adjustments: {
      summary:
        'The organizer can add or remove coins by hand. You always see the reason in your history.',
      detail: {
        title: 'Coin adjustments',
        blocks: [
          'The organizer can add or remove coins for one player, or the same amount for several players at once. Every adjustment goes into the history with its reason.',
          'When the organizer makes a mistake, they undo the adjustment. Nothing is deleted: the original stays in the history marked “Undone” and a new one with the opposite amount joins it. If you spent the coins in the meantime and a negative balance isn’t allowed, only what you have is taken back.',
        ],
      },
    },
    negativeBalance: {
      summary: 'Whether a balance can go below zero is up to the organizer.',
      detail: {
        title: 'Negative balance',
        blocks: [
          'When a negative balance isn’t allowed, penalties and adjustments stop at zero. When it is, you can go into debt, and under the poorer-player rule a debt counts as less than zero.',
        ],
      },
    },
    whoSeesWhat: {
      summary:
        'Everyone sees how many coins each player has, what task they have and what they won. What anyone reserves or bids on is secret.',
      detail: {
        title: 'Who sees what',
        blocks: [
          'Everyone sees:',
          [
            'every player’s coin balance,',
            'each player’s task for the current round (name, description, partners),',
            'whether a player has a reservation, but not for what,',
            'the number of interested players on tasks and rewards,',
            'which tasks are taken,',
            'rewards won and their targets.',
          ],
          'Only you and the organizers:',
          [
            'what you have reserved,',
            'what you bid on, how much, and whom you want to punish,',
            'your round results,',
            'your proposals while they wait,',
            'your stats and transaction history.',
          ],
          'When the organizer turns on public profiles, everyone sees the stats and transaction history. Your round results stay yours.',
          'Whoever loses an auction sees the winning bid after the evaluation.',
          'A pair invite is seen only by the two of you.',
          'In an anonymous poll nobody sees who voted for what. In a public one the organizer sees it all along, others once they have voted, and everyone once the poll is over.',
        ],
      },
    },
    groupSettings: {
      summary: 'The penalties, limits and a few other details are up to the organizer.',
      detail: {
        title: 'Group settings',
        blocks: [
          'The organizer can set:',
          [
            'the starting coins a new character receives when approved,',
            'the failed-task penalty,',
            'the no-task penalty for a round without a task,',
            'how many rewards a player can bid on and win per round,',
            'how many times a player can be the target of a punishment per round,',
            'whether a balance can go below zero,',
            'whether a task can be swapped during the current round,',
            'how many coins a player gets for an approved proposal,',
            'whether profiles are public, so everyone sees the others’ stats and history.',
          ],
        ],
      },
    },
  },
};
