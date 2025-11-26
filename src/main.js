import './style.css'

const API_KEY = import.meta.env.VITE_OPENAI_API_KEY;

// 대화 히스토리 저장 배열
let chatHistory = [
  {
    role: 'system',
    content: '당신은 친절한 저녁 메뉴 추천 챗봇입니다. 사용자의 요청에 따라 다양한 저녁 메뉴를 추천해주세요. 한국어로 대답해주세요.'
  }
];

// API Key 상태 확인 함수
async function checkAPIKey() {
  const statusElement = document.getElementById('api-status');
  if (!API_KEY) {
    statusElement.textContent = '❌ API Key가 설정되지 않았습니다';
    statusElement.className = 'api-status error';
    return false;
  }
  
  try {
    // 간단한 테스트 요청으로 API Key 검증
    const response = await fetch('https://api.openai.com/v1/models', {
      headers: {
        'Authorization': `Bearer ${API_KEY}`
      }
    });
    
    if (response.ok) {
      statusElement.textContent = '✅ API Key가 정상적으로 작동합니다';
      statusElement.className = 'api-status success';
      return true;
    } else {
      statusElement.textContent = '❌ API Key 인증 실패';
      statusElement.className = 'api-status error';
      return false;
    }
  } catch (error) {
    statusElement.textContent = '❌ API 연결 오류';
    statusElement.className = 'api-status error';
    return false;
  }
}

// ChatGPT API 호출 함수
async function callChatGPT(message) {
  if (!API_KEY) {
    throw new Error('API Key가 설정되지 않았습니다');
  }

  // 사용자 메시지를 히스토리에 추가
  chatHistory.push({
    role: 'user',
    content: message
  });

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${API_KEY}`
    },
    body: JSON.stringify({
      model: 'gpt-3.5-turbo',
      messages: chatHistory, // 전체 히스토리 전송
      max_tokens: 500,
      temperature: 0.7
    })
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.error?.message || 'API 호출 실패');
  }

  const data = await response.json();
  const botResponse = data.choices[0].message.content;
  
  // 봇 응답을 히스토리에 추가
  chatHistory.push({
    role: 'assistant',
    content: botResponse
  });
  
  return botResponse;
}

// 메시지 추가 함수
function addMessage(content, isUser = false) {
  const chatMessages = document.getElementById('chat-messages');
  const messageDiv = document.createElement('div');
  messageDiv.className = `message ${isUser ? 'user-message' : 'bot-message'}`;
  messageDiv.textContent = content;
  chatMessages.appendChild(messageDiv);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

// 메시지 전송 함수
async function sendMessage() {
  const input = document.getElementById('message-input');
  const message = input.value.trim();
  
  if (!message) return;
  
  // 사용자 메시지 표시
  addMessage(message, true);
  input.value = '';
  
  // 로딩 표시
  const loadingDiv = document.createElement('div');
  loadingDiv.className = 'message bot-message loading';
  loadingDiv.textContent = '메뉴를 추천하고 있어요...';
  const chatMessages = document.getElementById('chat-messages');
  chatMessages.appendChild(loadingDiv);
  chatMessages.scrollTop = chatMessages.scrollHeight;
  
  try {
    const response = await callChatGPT(message);
    chatMessages.removeChild(loadingDiv);
    addMessage(response, false);
  } catch (error) {
    chatMessages.removeChild(loadingDiv);
    addMessage(`오류가 발생했습니다: ${error.message}`, false);
  }
}

// 초기화
document.querySelector('#app').innerHTML = `
  <div class="container">
    <div id="api-status" class="api-status">API Key 확인 중...</div>
    <div class="chatbot-container">
      <h1>🍽️ 저녁 메뉴 추천 챗봇</h1>
      <div class="chat-messages" id="chat-messages">
        <div class="message bot-message">
          안녕하세요! 저녁 메뉴를 추천해드리는 챗봇이에요. 무엇을 드시고 싶으신가요?
        </div>
      </div>
      <div class="chat-input-container">
        <input 
          type="text" 
          id="message-input" 
          placeholder="메시지를 입력하세요..." 
          autocomplete="off"
        />
        <button id="send-button">전송</button>
      </div>
    </div>
  </div>
`;

// 이벤트 리스너 설정
document.getElementById('send-button').addEventListener('click', sendMessage);
document.getElementById('message-input').addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    sendMessage();
  }
});

// API Key 확인
checkAPIKey();
