
document.addEventListener('DOMContentLoaded', function() {
    const dateInput = document.getElementById('mealDate');
    const searchBtn = document.getElementById('searchBtn');
    const mealInfo = document.getElementById('mealInfo');
    const loading = document.getElementById('loading');
    
    // 오늘 날짜를 기본값으로 설정
    const today = new Date().toISOString().split('T')[0];
    dateInput.value = today;
    
    // 검색 버튼 클릭 이벤트
    searchBtn.addEventListener('click', function() {
        const selectedDate = dateInput.value;
        if (!selectedDate) {
            alert('날짜를 선택해주세요.');
            return;
        }
        
        fetchMealInfo(selectedDate);
    });
    
    // Enter 키로도 검색 가능하도록
    dateInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            searchBtn.click();
        }
    });
    
    // 급식정보 가져오기 함수
    async function fetchMealInfo(date) {
        // 날짜 형식을 YYYYMMDD로 변환
        const formattedDate = date.replace(/-/g, '');
        
        // API URL (산본고등학교)
        const apiUrl = `https://open.neis.go.kr/hub/mealServiceDietInfo?ATPT_OFCDC_SC_CODE=J10&SD_SCHUL_CODE=7530079&MLSV_YMD=${formattedDate}`;
        
        // 로딩 표시
        loading.style.display = 'block';
        mealInfo.innerHTML = '';
        
        try {
            // CORS 문제를 해결하기 위해 프록시 서버 사용
            const proxyUrl = 'https://api.allorigins.win/raw?url=' + encodeURIComponent(apiUrl);
            const response = await fetch(proxyUrl);
            
            if (!response.ok) {
                throw new Error('네트워크 오류가 발생했습니다.');
            }
            
            const xmlText = await response.text();
            const parser = new DOMParser();
            const xmlDoc = parser.parseFromString(xmlText, 'text/xml');
            
            // 급식정보 파싱
            const mealRows = xmlDoc.getElementsByTagName('row');
            
            if (mealRows.length === 0) {
                showNoData(date);
                return;
            }
            
            displayMealInfo(mealRows, date);
            
        } catch (error) {
            console.error('Error:', error);
            showError('급식정보를 불러오는데 실패했습니다. 다시 시도해주세요.');
        } finally {
            loading.style.display = 'none';
        }
    }
    
    // 급식정보 표시 함수
    function displayMealInfo(mealRows, date) {
        let html = `<h2>${formatDate(date)} 급식정보</h2>`;
        
        for (let i = 0; i < mealRows.length; i++) {
            const row = mealRows[i];
            
            const mealType = getTextContent(row, 'MMEAL_SC_NM') || '급식';
            const menu = getTextContent(row, 'DDISH_NM') || '';
            const calInfo = getTextContent(row, 'CAL_INFO') || '';
            const nutInfo = getTextContent(row, 'NTR_INFO') || '';
            
            if (menu) {
                // 메뉴에서 알레르기 정보 제거 및 포매팅
                const cleanMenu = formatMenu(menu);
                
                html += `
                    <div class="meal-card">
                        <div class="meal-type">${mealType}</div>
                        <div class="meal-menu">
                            <strong>메뉴:</strong><br>
                            ${cleanMenu}
                            ${calInfo ? `<br><br><strong>칼로리:</strong> ${calInfo}` : ''}
                        </div>
                    </div>
                `;
            }
        }
        
        mealInfo.innerHTML = html;
    }
    
    // XML에서 텍스트 내용 가져오기
    function getTextContent(row, tagName) {
        const element = row.getElementsByTagName(tagName)[0];
        return element ? element.textContent : '';
    }
    
    // 메뉴 포매팅 (알레르기 정보 제거 및 줄바꿈 처리)
    function formatMenu(menu) {
        return menu
            .replace(/<br\s*\/?>/gi, '\n') // <br> 태그를 줄바꿈으로 변환
            .replace(/\([0-9.,*]+\)/g, '') // 알레르기 정보 제거
            .replace(/\s+/g, ' ') // 여러 공백을 하나로
            .trim()
            .split('\n')
            .map(item => item.trim())
            .filter(item => item)
            .join('\n• ')
            .replace(/^/, '• '); // 첫 번째 항목에도 불릿 추가
    }
    
    // 날짜 포매팅
    function formatDate(dateString) {
        const date = new Date(dateString);
        const year = date.getFullYear();
        const month = date.getMonth() + 1;
        const day = date.getDate();
        const dayNames = ['일', '월', '화', '수', '목', '금', '토'];
        const dayOfWeek = dayNames[date.getDay()];
        
        return `${year}년 ${month}월 ${day}일 (${dayOfWeek})`;
    }
    
    // 데이터 없음 표시
    function showNoData(date) {
        mealInfo.innerHTML = `
            <div class="no-data">
                ${formatDate(date)}에 급식정보가 없습니다.<br>
                주말이거나 공휴일일 수 있습니다.
            </div>
        `;
    }
    
    // 오류 표시
    function showError(message) {
        mealInfo.innerHTML = `<div class="error">${message}</div>`;
    }
});
