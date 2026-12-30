export function QuizHelp(){
 return <details className="quiz-help"><summary>How to play</summary>
  <p>Choose an answer and it is checked at once. On maps and sliders, adjust your answer, then select <strong>Check answer</strong>. Each answer earns up to 100 points, multiplied by difficulty. Close answers earn part of the points, and a streak of correct answers adds a bonus. Enter moves to the next question.</p>
  <dl>
   <div><dt>Daily trail</dt><dd>Ten questions that are the same for everyone on that date. Medium difficulty, no timer. Your first run of the day is the one that counts. Finishing it adds a day to your streak. One missed day is forgiven; two in a row start over. The streak is saved in this browser only.</dd></div>
   <div><dt>Classic</dt><dd>Ten mixed questions at the difficulty you choose. Turn on the speed bonus to earn extra for fast correct answers.</dd></div>
   <div><dt>Challenge a friend</dt><dd>After a daily or Classic run, share your score with a link that gives a friend the same ten questions. The link holds the run itself; nothing is saved elsewhere.</dd></div>
   <div><dt>Second try</dt><dd>After a run, “Try the ones you missed” replays only those questions. Correct answers stamp your passport, but nothing counts towards best scores or the leaderboard.</dd></div>
   <div><dt>Review</dt><dd>Questions you miss come back after 1 day, then 3, then 7. Get one right all three times and it is cleared; miss it and it starts over. Reviews stamp your passport, but nothing counts towards best scores or the leaderboard. The list holds up to 60 questions, is saved in this browser only, and is not part of the progress link.</dd></div>
   <div><dt>Passport</dt><dd>A correct answer in any mode stamps the country it was about: the named or winning country, or every country in a podium or a “guess the gap” question. Cities stamp their country if it is one of the 89. “Hunt for missing countries” asks only about countries you have not stamped, at the difficulty chosen on the start screen. Stamped countries light up on the map on the start screen. Stamps are saved in this browser only.</dd></div>
   <div><dt>Play one region</dt><dd>Ten questions that stay in Africa, the Americas, Asia, Europe or Oceania, at the Classic difficulty. Every second one is about a country you haven’t stamped, while there are any. There is no best score. “Closest value” isn’t asked here, and Oceania has fewer question styles because only four of its countries are in the quiz.</dd></div>
   <div><dt>Region badges</dt><dd>Stamp every quiz country in a region to earn its badge, and all 89 for the World badge. The rings in the passport show how close you are.</dd></div>
   <div><dt>Country pages</dt><dd>In the passport, choose a stamped country to see its capital, what it stands out for and how it ranks.</dd></div>
   <div><dt>Your strengths</dt><dd>Shows how your last 20 answers in each question style went. “Practise” asks ten questions in your weakest style, with no timer. It has no best score, but correct answers stamp your passport.</dd></div>
   <div><dt>Save or move your progress</dt><dd>The passport has a button that makes a private link with your stamps, daily streak, best scores and latest daily result. Open it on another device to add them there. It is a copy, so make a new one after you play more.</dd></div>
   <div><dt>Leaderboard</dt><dd>Post your first daily run of the day if you want to. “Week” adds up everyone’s posted scores from Monday to Sunday. The day after you post, the start screen shows where you finished. A name is picked for you, or use three initials. Scores are worked out in each player’s browser, so treat the board as friendly competition.</dd></div>
   <div><dt>Survival</dt><dd>You start with three lives and lose one for each miss. Five correct answers in a row win one back, up to three. Difficulty rises after questions 4 and 9.</dd></div>
   <div><dt>Flags, capitals, cities</dt><dd>Four options. Name the country for a flag, pick a country’s capital, or say which country a city is in.</dd></div>
   <div><dt>Mystery country</dt><dd>Say which country the numbers describe. You start with three. Up to three hints add more numbers, the region and the outline. A right answer earns all the points without hints, then 80%, 60% and 40%.</dd></div>
   <div><dt>Head to head / Then vs now</dt><dd>Choose the country with the higher value, or the greater population growth for Then vs now.</dd></div>
   <div><dt>Podiums</dt><dd>Put three places on the podium: highest value in 1st, middle in 2nd, lowest in 3rd. Drag a card, or select it and then select a position. Each pair in the right order earns credit.</dd></div>
   <div><dt>Closest value</dt><dd>Four countries show their values. Pick the one nearest the hidden country. The runner-up still earns some points.</dd></div>
   <div><dt>Guess the gap</dt><dd>Choose the ratio: the first country’s value divided by the second country’s value.</dd></div>
   <div><dt>Odd one out</dt><dd>Choose the country that does not share a land border with the named country.</dd></div>
   <div><dt>Languages</dt><dd>Choose the country with the most people who can speak the language, as a first or second language. Count people, not the share of the population.</dd></div>
   <div><dt>Find the country</dt><dd>Tap where the named country is. The first tap zooms in; tap again to move the pin. Inside the country or within 50 km is correct, or 150 km for small countries. A near miss earns up to half, falling to nothing 1,000 km further out. On hard, the borders are faint and the countries smaller.</dd></div>
   <div><dt>Pin the city</dt><dd>Zoom or pan the map, then tap to place your guess. Dragging pans the map without placing a pin. The closer the pin, the more you score.</dd></div>
   <div><dt>Estimate</dt><dd>Move the slider to your estimate. The closer you are, the more you score.</dd></div>
  </dl>
  <p>Use Tab to move between controls and Enter or Space to select. Arrow keys adjust sliders. To flag a confusing or incorrect question, use <strong>Report this question</strong>.</p>
 </details>;
}
