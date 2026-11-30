const http = require('http');

http.get('http://localhost:3000/', (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    console.log('--- ROOT META VERIFICATION ---');
    console.log('Status:', res.statusCode);
    const titleMatch = data.match(/<title>(.*?)<\/title>/i);
    const ogImageMatch = data.match(/<meta property="og:image" content="(.*?)"\/>/i);
    const ogTitleMatch = data.match(/<meta property="og:title" content="(.*?)"\/>/i);
    const ogDescMatch = data.match(/<meta property="og:description" content="(.*?)"\/>/i);
    const twitterImgMatch = data.match(/<meta name="twitter:image" content="(.*?)"\/>/i);
    console.log('Title:', titleMatch ? titleMatch[1] : 'NOT FOUND');
    console.log('OG Image:', ogImageMatch ? ogImageMatch[1] : 'NOT FOUND');
    console.log('OG Title:', ogTitleMatch ? ogTitleMatch[1] : 'NOT FOUND');
    console.log('OG Description:', ogDescMatch ? ogDescMatch[1] : 'NOT FOUND');
    console.log('Twitter Image:', twitterImgMatch ? twitterImgMatch[1] : 'NOT FOUND');
  });
});
