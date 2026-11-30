// ===== Test modes and timing =====
export const MODES = ['time', 'custom'];
export const TIME_OPTIONS = [1, 2, 3, 5, 10, 15, 20, 25];

// ===== Weekly leaderboard settings (must match the server) =====
export const LEADERBOARD_SECONDS = 60; // only the 1 minute test counts
export const LEADERBOARD_MIN_ACCURACY = 90;
export const LEADERBOARD_SIZE = 1; // only 1 winner: the weekly Champion

// ===== On-screen keyboard colors for each theme =====
export const KEYBOARD_COLORS = {
  dark: {
    bg: 'rgba(255,255,255,0.04)',
    key: 'rgba(255,255,255,0.08)',
    keyText: '#e5e7eb',
    border: 'rgba(255,255,255,0.15)',
    pressed: '#facc15',
    pressedText: '#000000',
    next: '#3b82f6',
    nextText: '#ffffff',
  },
  light: {
    bg: 'rgba(0,0,0,0.03)',
    key: 'rgba(0,0,0,0.06)',
    keyText: '#1f2937',
    border: 'rgba(0,0,0,0.15)',
    pressed: '#f59e0b',
    pressedText: '#000000',
    next: '#3b82f6',
    nextText: '#ffffff',
  },
  sepia: {
    bg: 'rgba(90,74,46,0.06)',
    key: 'rgba(90,74,46,0.12)',
    keyText: '#5a4a2e',
    border: 'rgba(90,74,46,0.3)',
    pressed: '#5a4a2e',
    pressedText: '#ffffff',
    next: '#b45309',
    nextText: '#ffffff',
  },
};

// ===== Shared fade/slide-in animation for mode switches (Time / Custom) =====
export const MODE_TRANSITION_STYLE = `
  @keyframes modeFadeSlideIn {
    0% {
      opacity: 0;
      transform: translateY(10px);
    }
    100% {
      opacity: 1;
      transform: translateY(0);
    }
  }
  .mode-fade-in {
    animation: modeFadeSlideIn 0.32s ease-out both;
  }
`;

// ===== Animations for the weekly Champion card =====
export const LEADERBOARD_STYLE = `
  @keyframes lbShimmer { 0% { background-position: 0% center; } 100% { background-position: 200% center; } }
  @keyframes lbFloat { 0%, 100% { transform: translateY(0) rotate(-4deg); } 50% { transform: translateY(-6px) rotate(4deg); } }
  @keyframes lbGlow {
    0%, 100% { box-shadow: 0 0 20px rgba(250, 204, 21, 0.20); }
    50% { box-shadow: 0 0 40px rgba(250, 204, 21, 0.50); }
  }
  @keyframes lbFall {
    0% { transform: translateY(-20px) rotate(0deg); opacity: 0; }
    15% { opacity: 1; }
    100% { transform: translateY(280px) rotate(360deg); opacity: 0; }
  }
  .lb-gold-name {
    background: linear-gradient(90deg, #eab308, #facc15, #fef08a, #facc15, #eab308);
    background-size: 200% auto;
    -webkit-background-clip: text;
    background-clip: text;
    -webkit-text-fill-color: transparent;
    color: transparent;
    animation: lbShimmer 3s linear infinite;
  }
  .lb-crown { display: inline-block; animation: lbFloat 2.4s ease-in-out infinite; }
  .lb-glow { animation: lbGlow 2.6s ease-in-out infinite; }
  .lb-confetti { position: absolute; inset: 0; pointer-events: none; }
  .lb-confetti span { position: absolute; top: 0; font-size: 18px; animation: lbFall 2.8s ease-in forwards; }
`;

// ===== Confetti pieces for the moment someone takes the crown =====
export const CONFETTI = Array.from({ length: 18 }, (_, i) => ({
  left: `${(i * 37) % 100}%`,
  delay: `${(i % 6) * 0.18}s`,
  emoji: ['🎉', '✨', '⭐', '🎊'][i % 4],
}));

// ===== PDF report quotes (by level) =====
export const QUOTES = {
  beginner: [
    'Every expert was once a beginner. Keep typing!',
    'Small daily practice creates big results.',
    'Slow progress is still progress.',
  ],
  learner: [
    'You are improving. Consistency is your superpower!',
    'Practice makes progress, not perfection.',
    'Every test makes your fingers smarter.',
  ],
  intermediate: [
    'Great speed! Now focus on accuracy to level up.',
    'You are on the right track. Keep pushing!',
    'Discipline today, speed tomorrow.',
  ],
  advanced: [
    'Excellent typing! You are ahead of most people.',
    'Speed with accuracy is real mastery.',
    'Your hard work is clearly paying off!',
  ],
  expert: [
    'Outstanding! You are typing like a pro.',
    'Elite speed! Keep defending your record.',
    'Legendary fingers at work!',
  ],
};

// ===== Custom mode: ready-made paragraphs =====
export const PRESET_PARAGRAPHS = [
  {
    title: '🌍 Countries of the World',
    text: 'There are more than 195 countries in the world spread across seven continents each with its own culture history language and traditions. Asia is the largest and most populated continent in the world. It is known as the birthplace of many ancient civilizations religions and inventions. Asia is home to famous landmarks like the Great Wall of China the Himalayas and modern technological nations. Africa is often called the cradle of humanity because some of the earliest human civilizations began there. It is famous for its wildlife deserts rivers and cultural diversity. Europe is known for its rich history art science and architecture. Many important historical events including the Renaissance and Industrial Revolution started in Europe. North America is a continent filled with natural wonders advanced cities and diverse cultures. South America is known for the Amazon Rainforest the Andes Mountains and colorful traditions. Oceania is the smallest continent by land area and is surrounded by the Pacific Ocean. Antarctica is the coldest continent in the world and does not have any permanent countries or cities. Together these continents and countries make our world diverse fascinating and connected.',
  },
  {
    title: '🗳️ What is Democracy',
    text: 'Democracy is a system of government where the people of a country choose their leaders by voting. In simple words democracy means rule by the people. Instead of one king dictator or small group controlling everything the citizens have the power to decide who will lead the country and make important laws. In a democracy people usually vote in elections every few years. Different political parties and leaders explain their ideas plans and promises to the public. Citizens then choose the leaders they trust the most. Democracy works on a few simple ideas. First every citizen has equal rights and an equal vote. Second laws apply to everyone equally including leaders. Third people are free to speak share opinions practice religion and criticize the government peacefully. Fourth if citizens are unhappy with their leaders they can vote for different leaders in the next election. Countries like India the United States Canada Japan Germany and many others are democratic nations. In India people vote to elect representatives such as Members of Parliament and state leaders. These representatives then make decisions about education roads healthcare jobs security and other important matters. Democracy is important because it gives ordinary people a voice in how their country is run. It encourages freedom equality and participation. However democracy also requires responsible citizens fair elections honest leaders and respect for laws.',
  },
  {
    title: '⚖️ What is Socialism',
    text: 'Socialism is a political and economic system where the government or the people together control important things like healthcare education transportation electricity water and large industries so that everyone in society can benefit equally. The main idea of socialism is fairness making sure rich and poor people both have access to basic needs and opportunities. In simple words socialism believes that a country wealth and resources should help all people not only a small number of rich individuals or companies. It tries to reduce the gap between the rich and the poor. Imagine a village where only a few people own all the farms water and food. The rich become richer while poor people struggle to survive. Socialism says that important resources should be shared more fairly so everyone can live a decent life. In socialist systems the government often collects taxes from people and businesses. That money is then used to provide public services such as free or affordable education hospitals and healthcare public transport financial support for poor people and roads electricity and water services. Many modern countries use a mix of socialism and capitalism. Countries like Sweden Norway Canada and even India use some socialist ideas such as public schools government hospitals and welfare programs while also allowing private businesses and companies to operate. Supporters of socialism say it helps reduce poverty provides equal opportunities and protects ordinary people.',
  },
  {
    title: '👨‍👩‍👧 Why Parents Want Engineers',
    text: 'In India many parents dream that their children will become engineers or doctors. This thinking has been common for many decades and comes from deep cultural economic and social reasons. Understanding why parents push their kids toward engineering helps us see the bigger picture of Indian society its values and its aspirations. Engineering has long been seen as a symbol of stability and success in India. After independence India focused heavily on industrialization and technical development. Institutions like the Indian Institutes of Technology were established and engineers became highly respected in society. Over time this created a cultural belief that engineering equals a good life. Parents who struggled financially naturally wanted their children to have secure well paying jobs. Engineering especially in fields like computer science electronics and mechanical offered exactly that kind of stability. A government or private sector engineering job meant a steady income housing allowance and social respect. Another big reason is social pressure and comparison. In many Indian communities parents are judged by what their children achieve. If a neighbor child becomes an engineer the family gains respect and status. This comparison culture pushes many parents to guide their children toward the same path without always considering the child individual interests or talents. Engineering colleges also became easier to access over time. With thousands of colleges across India getting an engineering degree became more achievable for middle class families. Parents saw it as a practical investment in their child future. However times are changing slowly. Many young people today are choosing careers in arts music design entrepreneurship and sports.',
  },
];