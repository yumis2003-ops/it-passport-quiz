const axios = require('axios');
const cheerio = require('cheerio');
const fs = require('fs');

const exams = [
  '05_haru', '04_haru', '03_haru', '02_aki', '01_aki',
  '31_haru', '30_aki', '30_haru', '29_aki', '29_haru'
];

const ansMap = {'ア':0, 'イ':1, 'ウ':2, 'エ':3};
const results = [];
let idCounter = 1;

async function scrapeQuestion(exam, qNum) {
  const url = `https://www.itpassportsiken.com/kakomon/${exam}/q${qNum}.html`;
  try {
    const response = await axios.get(url, { timeout: 10000 });
    const $ = cheerio.load(response.data);
    
    const questionText = $('#mondai').text().trim();
    if (!questionText) return null;
    
    const options = [];
    $('.selectList li').each((i, el) => {
      // remove the button text (ア, イ, ウ, エ)
      const text = $(el).text().replace(/^[アイウエ]/, '').trim();
      options.push(text);
    });
    
    const answerChar = $('#answerChar').text().trim();
    const answer = ansMap[answerChar] !== undefined ? ansMap[answerChar] : -1;
    
    let explanation = $('#kaisetsu').html();
    if (explanation) {
      explanation = explanation.replace(/<[^>]*>?/gm, '').trim(); // Remove HTML tags
    } else {
      explanation = '解説はありません。';
    }
    
    let categoryText = '';
    // Find category from "<h3>分類 :</h3><div>..."
    $('h3').each((i, el) => {
      if ($(el).text().includes('分類')) {
        categoryText = $(el).next('div').text();
      }
    });
    
    let category = 'strategy';
    if (categoryText.includes('マネジメント')) category = 'management';
    else if (categoryText.includes('テクノロジ')) category = 'technology';
    
    return {
      id: idCounter++,
      category: category,
      question: questionText,
      options: options.length === 4 ? options : ["選択肢A", "選択肢B", "選択肢C", "選択肢D"],
      answer: answer,
      explanation: explanation
    };
  } catch (error) {
    console.error(`Failed to fetch ${exam} Q${qNum}:`, error.message);
    return null;
  }
}

async function run() {
  console.log('Starting scraper...');
  // Scrape exams
  for (const exam of exams) {
    console.log(`Fetching exam ${exam}...`);
    // Batch process 20 requests at a time to avoid rate limits / overwhelming
    for (let batch = 0; batch < 5; batch++) {
      const promises = [];
      for (let i = 1; i <= 20; i++) {
        const qNum = batch * 20 + i;
        promises.push(scrapeQuestion(exam, qNum));
      }
      const batchResults = await Promise.all(promises);
      batchResults.forEach(res => {
        if (res && res.answer !== -1) results.push(res);
      });
      // Small delay between batches
      await new Promise(resolve => setTimeout(resolve, 500));
    }
  }
  
  const jsContent = `// ITパスポート 過去問データ (実際の試験データ)
const quizData = ${JSON.stringify(results, null, 2)};
`;
  fs.writeFileSync('/Volumes/KIOXIA/試し/Quiz/questions.js', jsContent, 'utf-8');
  console.log(`Finished! Saved ${results.length} questions to questions.js.`);
}

run();
