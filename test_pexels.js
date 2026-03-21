const https = require('https');
https.get('https://images.pexels.com/photos/10976649/pexels-photo-10976649.jpeg?auto=compress&cs=tinysrgb&w=600', {
    headers: {
        'User-Agent': 'Mozilla/5.0'
    }
}, (res) => {
    console.log('Status Code:', res.statusCode);
    console.log('Headers:', res.headers);
}).on('error', (e) => {
    console.error(e);
});
