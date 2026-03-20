// Quiz data
let quizLibrary = [];

// 从JSON文件加载问题
async function loadQuestions() {
    try {
        const response = await fetch('questions.json');
        const data = await response.json();
        quizLibrary = data.mcqs.map(mcq => ({
            question: mcq.question_en,
            options: mcq.options.map((option, index) => ({
                text: `${String.fromCharCode(65 + index)}. ${option}`,
                correct: index === mcq.answer_index
            })),
            context: ""
        }));
        initGame();
    } catch (error) {
        console.error('Error loading questions:', error);
        // 使用默认问题作为后备
        quizLibrary = [
            {
                question: "What is the symbol of Sodium?",
                options: [
                    { text: "A. Na", correct: true },
                    { text: "B. K", correct: false },
                    { text: "C. Li", correct: false },
                    { text: "D. H", correct: false }
                ],
                context: "Sodium (Na) is an alkali metal commonly found in salts."
            },
            {
                question: "Which planet is known as the Red Planet?",
                options: [
                    { text: "A. Earth", correct: false },
                    { text: "B. Mars", correct: true },
                    { text: "C. Jupiter", correct: false },
                    { text: "D. Venus", correct: false }
                ],
                context: "Mars is called the Red Planet because of its reddish appearance due to iron oxide (rust) on its surface."
            },
            {
                question: "What is the chemical formula for water?",
                options: [
                    { text: "A. H2O", correct: true },
                    { text: "B. CO2", correct: false },
                    { text: "C. O2", correct: false },
                    { text: "D. NaCl", correct: false }
                ],
                context: "Water is composed of two hydrogen atoms and one oxygen atom, giving it the chemical formula H2O."
            },
            {
                question: "Which is the largest ocean on Earth?",
                options: [
                    { text: "A. Atlantic Ocean", correct: false },
                    { text: "B. Indian Ocean", correct: false },
                    { text: "C. Pacific Ocean", correct: true },
                    { text: "D. Arctic Ocean", correct: false }
                ],
                context: "The Pacific Ocean is the largest and deepest ocean on Earth, covering more than 60 million square miles."
            },
            {
                question: "What is the capital of France?",
                options: [
                    { text: "A. Berlin", correct: false },
                    { text: "B. Madrid", correct: false },
                    { text: "C. London", correct: false },
                    { text: "D. Paris", correct: true }
                ],
                context: "Paris is the capital and most populous city of France, known for its art, fashion, and cuisine."
            }
        ];
        initGame();
    }
}

// State variables
let currentQuestionIndex = 0;
let selectedAnswer = null;
let isDragging = false;
let startX = 0;
let startY = 0;
let currentCard = null;
let currentQuiz = null;
let isAnimating = false;

// DOM elements
let cardContainer, resultDiv, correctAnswerDiv, contextDiv, questionDiv, popup, popupMessage, nextButton;

// Generate cards for current question
function generateCards() {
    // Clear existing cards
    cardContainer.innerHTML = '';
    
    currentQuiz.options.forEach((option, index) => {
        const card = document.createElement('div');
        card.className = 'card';
        card.textContent = option.text;
        card.dataset.correct = option.correct;
        card.style.zIndex = currentQuiz.options.length - index; // Stack cards with higher z-index on top
        
        // Add touch event listeners
        card.addEventListener('touchstart', handleStart, false);
        card.addEventListener('touchmove', handleMove, false);
        card.addEventListener('touchend', handleEnd, false);
        
        // Add mouse event listeners
        card.addEventListener('mousedown', handleStart, false);
        card.addEventListener('mousemove', handleMove, false);
        card.addEventListener('mouseup', handleEnd, false);
        card.addEventListener('mouseleave', handleEnd, false);
        
        cardContainer.appendChild(card);
    });
}

// Handle start of drag
function handleStart(e) {
    const touch = e.type === 'touchstart' ? e.touches[0] : e;
    startX = touch.clientX;
    startY = touch.clientY;
    isDragging = true;
    currentCard = e.target.closest('.card');
}

// Handle drag movement
function handleMove(e) {
    if (!isDragging) return;
    e.preventDefault();
    
    const touch = e.type === 'touchmove' ? e.touches[0] : e;
    const currentX = touch.clientX;
    const currentY = touch.clientY;
    const deltaX = currentX - startX;
    const deltaY = currentY - startY;
    
    // Calculate rotation based on horizontal movement
    const rotate = deltaX * 0.1;
    
    // Update card position and rotation
    currentCard.style.transform = `translate(${deltaX}px, ${deltaY}px) rotate(${rotate}deg)`;
    
    // Change background color based on direction
    if (deltaX > 0) {
        currentCard.style.backgroundColor = 'rgba(76, 175, 80, 0.2)'; // Green
    } else if (deltaX < 0) {
        currentCard.style.backgroundColor = 'rgba(255, 77, 77, 0.2)'; // Red
    } else {
        currentCard.style.backgroundColor = 'white';
    }
}

// Handle end of drag
function handleEnd(e) {
    if (!isDragging) return;
    isDragging = false;
    
    const touch = e.type === 'touchend' ? e.changedTouches[0] : e;
    const endX = touch.clientX;
    const deltaX = endX - startX;
    
    if (deltaX > 100) {
        // Swipe right - select answer
        swipeRight();
    } else if (deltaX < -100) {
        // Swipe left - reject answer
        swipeLeft();
    } else {
        // Reset card position
        currentCard.style.transform = 'translate(0, 0) rotate(0deg)';
        currentCard.style.backgroundColor = 'white';
    }
}

// Show popup function
function showPopup(message, isCorrect) {
    popupMessage.textContent = message;
    popupMessage.style.color = isCorrect ? '#4caf50' : '#f44336';
    popup.style.display = 'flex';
}

// Swipe right function
function swipeRight() {
    if (isAnimating) return;
    
    currentCard = cardContainer.firstChild;
    if (!currentCard) return;
    
    isAnimating = true;
    const isCorrect = currentCard.dataset.correct === 'true';
    
    // Set final background color based on correctness
    currentCard.style.backgroundColor = isCorrect ? 'rgba(76, 175, 80, 0.7)' : 'rgba(255, 77, 77, 0.7)';
    
    // Animate card off to the right
    currentCard.style.transform = 'translate(100vw, 0) rotate(30deg)';
    currentCard.style.transition = 'transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1), background-color 0.3s ease';
    
    // Remove card
    setTimeout(() => {
        currentCard.remove();
        isAnimating = false;
        
        // Show popup based on correctness
        if (isCorrect) {
            showPopup('Correct!', true);
        } else {
            showPopup('Wrong!', false);
        }
    }, 500);
}

// Swipe left function
function swipeLeft() {
    if (isAnimating) return;
    
    currentCard = cardContainer.firstChild;
    if (!currentCard) return;
    
    isAnimating = true;
    const isCorrect = currentCard.dataset.correct === 'true';
    
    // Set final background color to red if rejecting correct answer
    if (isCorrect) {
        currentCard.style.backgroundColor = 'rgba(255, 77, 77, 0.7)';
    }
    
    // Animate card off to the left
    currentCard.style.transform = 'translate(-100vw, 0) rotate(-30deg)';
    currentCard.style.transition = 'transform 0.5s cubic-bezier(0.34, 1.56, 0.64, 1), background-color 0.3s ease';
    
    // Remove card
    setTimeout(() => {
        currentCard.remove();
        isAnimating = false;
        
        // Check remaining cards after removal
        const remainingCards = cardContainer.children.length;
        
        if (isCorrect) {
            // Correct answer rejected, show wrong popup
            showPopup('Wrong!', false);
        } else if (remainingCards === 0) {
            // All cards swiped left, move to next question
            showPopup('No more options!', false);
        }
    }, 500);
}

// Move to next question
function moveToNextQuestion() {
    currentQuestionIndex++;
    if (currentQuestionIndex >= quizLibrary.length) {
        // All questions completed
        showFinalResult();
    } else {
        // Move to next question
        currentQuiz = quizLibrary[currentQuestionIndex];
        questionDiv.textContent = currentQuiz.question;
        generateCards();
    }
    // Hide popup
    popup.style.display = 'none';
}

// Handle next button click
function handleNextButtonClick() {
    moveToNextQuestion();
}

// Initialize the game
function initGame() {
    currentQuestionIndex = 0;
    currentQuiz = quizLibrary[currentQuestionIndex];
    questionDiv.textContent = currentQuiz.question;
    resultDiv.style.display = 'none';
    generateCards();
}

// Show final result after all questions are completed
function showFinalResult() {
    // Hide card container
    cardContainer.style.display = 'none';
    
    // Update question element to show game over
    questionDiv.innerHTML = '<h2>Game Over!</h2><p>Thank you for participation!</p>';
    
    // Create restart button
    const gameContainer = document.querySelector('.game-container');
    
    // Remove any existing restart button
    const existingRestartButton = document.getElementById('restartButton');
    if (existingRestartButton) {
        existingRestartButton.remove();
    }
    
    // Create new restart button
    const restartButton = document.createElement('button');
    restartButton.id = 'restartButton';
    restartButton.textContent = 'Play Again';
    restartButton.onclick = restartGame;
    
    // Add the button to the game container
    gameContainer.appendChild(restartButton);
    
    // Hide the old result div
    resultDiv.style.display = 'none';
}

// Restart game
function restartGame() {
    // Show card container again
    cardContainer.style.display = 'block';
    
    // Remove restart button if it exists
    const restartButton = document.getElementById('restartButton');
    if (restartButton) {
        restartButton.remove();
    }
    
    initGame();
}

// Initialize the quiz
document.addEventListener('DOMContentLoaded', function() {
    // DOM elements
    cardContainer = document.getElementById('card-container');
    resultDiv = document.getElementById('result');
    correctAnswerDiv = document.getElementById('correct-answer');
    contextDiv = document.getElementById('context');
    questionDiv = document.getElementById('question');
    popup = document.getElementById('popup');
    popupMessage = document.getElementById('popupMessage');
    nextButton = document.getElementById('nextButton');
    
    // Event listeners
    nextButton.addEventListener('click', handleNextButtonClick);
    
    loadQuestions();
});