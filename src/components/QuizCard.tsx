import { useState } from 'react';
import type { QuizFact } from '../game/types';
import { QUIZ_REWARD_POINTS } from '../game/scoring';
import { Icon } from './Icon';

interface QuizCardProps {
  quiz: QuizFact;
  onDone: (correct: boolean) => void;
}

/** Between-level "Fan Fact" quiz. One question, instant friendly explanation. */
export function QuizCard({ quiz, onDone }: QuizCardProps): React.JSX.Element {
  const [picked, setPicked] = useState<number | null>(null);
  const answered = picked !== null;
  const correct = picked === quiz.correctIndex;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="quiz-title">
      <div className="modal-card quiz-card">
        <div className="quiz-eyebrow">
          <Icon name="lightbulb" size={12} />
          Fan Fact
        </div>
        <h2 id="quiz-title" className="quiz-question">
          {quiz.question}
        </h2>

        <div className="quiz-choices">
          {quiz.choices.map((choice, index) => {
            let stateClass = '';
            let markClass = '';
            if (answered) {
              if (index === quiz.correctIndex) {
                stateClass = 'quiz-choice-correct';
                markClass = 'quiz-mark-correct';
              } else if (index === picked) {
                stateClass = 'quiz-choice-wrong';
                markClass = 'quiz-mark-wrong';
              } else {
                stateClass = 'quiz-choice-dim';
              }
            }
            return (
              <button
                key={choice}
                type="button"
                className={`quiz-choice ${stateClass}`}
                disabled={answered}
                onClick={() => setPicked(index)}
              >
                <span className="quiz-letter" aria-hidden="true">
                  {String.fromCharCode(65 + index)}
                </span>
                <span style={{ flex: 1 }}>{choice}</span>
                {answered && (index === quiz.correctIndex || index === picked) && (
                  <span className={`quiz-mark ${markClass}`} aria-hidden="true">
                    <Icon name={index === quiz.correctIndex ? 'check' : 'cross'} size={14} />
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {answered && (
          <div className={`quiz-result ${correct ? 'quiz-result-correct' : ''}`}>
            <div>
              <h3>{correct ? 'Nice catch!' : "That's the trick of it."}</h3>
              {correct && (
                <div className="quiz-reward-line">
                  <span className="quiz-reward-chip">
                    <Icon name="sparkles" size={12} />
                    +{QUIZ_REWARD_POINTS} pts
                  </span>
                  <span className="quiz-reward-chip quiz-reward-chip-coin">
                    <Icon name="coin" size={12} />
                    +{quiz.rewardCoins}
                  </span>
                </div>
              )}
            </div>
            <p>{quiz.explanation}</p>
            <button
              type="button"
              className="btn btn-primary btn-big btn-block"
              onClick={() => onDone(correct)}
              autoFocus
            >
              Continue
              <Icon name="arrow-right" size={14} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
