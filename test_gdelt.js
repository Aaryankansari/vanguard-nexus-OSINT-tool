async function testGdelt() {
    const GDELT_GEO_URL = 'https://api.gdeltproject.org/api/v2/geo/geo';
    const params = new URLSearchParams({
        query: 'protest',
        format: 'geojson',
        maxrecords: '10',
        timespan: '24h',
    });

    console.log('Testing GDELT access...');
    try {
        const response = await fetch(`${GDELT_GEO_URL}?${params}`, {
            headers: { 'User-Agent': 'Antigravity-OSINT-Tester' },
        });
        console.log('Status:', response.status);
        if (response.ok) {
            const data = await response.json();
            console.log('Got', data?.features?.length, 'events');
        } else {
            console.error('Failed:', await response.text());
        }
    } catch (err) {
        console.error('Error:', err);
    }
}

testGdelt();
