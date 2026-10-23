import React, { useState, useRef, useEffect } from 'react';
import maleVideo from "../assets/Videos/male-ai.mp4";
import femaleVideo from "../assets/Videos/female-ai.mp4";
import Timer from './Timer';
import { motion } from "motion/react";
import { FaMicrophone, FaMicrophoneSlash } from 'react-icons/fa';
import axios from "axios";
import { ServerUrl } from '../App';
import { BsArrowRight } from 'react-icons/bs';

const SpeechRecognitionAPI =
  typeof window !== "undefined"
    ? window.SpeechRecognition || window.webkitSpeechRecognition
    : null;

const Step2Interview = ({ interviewData, onFinish }) => {
  const { interviewId, questions, userName } = interviewData;

  const [isIntroPhase, setIsIntroPhase] = useState(true);
  const [voiceReady, setVoiceReady] = useState(false);
  const [questionReady, setQuestionReady] = useState(false); // true once AI finished reading the question
  const [isMicOn, setIsMicOn] = useState(true);
  const [isAIPlaying, setIsAIPlaying] = useState(false);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState("");
  const [timeLeft, setTimeLeft] = useState(questions[0]?.timeLimit || 60);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFinishing, setIsFinishing] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [finishError, setFinishError] = useState("");
  const [micError, setMicError] = useState("");
  const [voiceGender, setVoiceGender] = useState("female");
  const [subtitle, setSubtitle] = useState("");

  const videoRef = useRef(null);
  const recognitionRef = useRef(null);
  const voiceRef = useRef(null);
  const speakIdRef = useRef(0);
  const shouldListenRef = useRef(false);
  const isMicOnRef = useRef(true);
  const isAIPlayingRef = useRef(false);

  useEffect(() => { isMicOnRef.current = isMicOn; }, [isMicOn]);

  const currentQuestion = questions[currentIndex];
  const isLastQuestion = currentIndex + 1 >= questions.length;
  const videoSource = voiceGender === "male" ? maleVideo : femaleVideo;

  // ---------------- Mic helpers (refs only, so no stale closures) ----------------
  const startMic = () => {
    const rec = recognitionRef.current;
    if (!rec || isAIPlayingRef.current) return;
    shouldListenRef.current = true;
    try {
      rec.start();
    } catch {
      // already running; ignore
    }
  };

  const stopMic = () => {
    shouldListenRef.current = false;
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
  };

  const toggleMic = () => {
    if (isMicOn) {
      isMicOnRef.current = false;
      stopMic();
      setIsMicOn(false);
    } else {
      isMicOnRef.current = true;
      setIsMicOn(true);
      setMicError("");
      if (questionReady && !feedback) startMic();
    }
  };

  // ---------------- Load a voice (never blocks the interview) ----------------
  useEffect(() => {
    const synth = window.speechSynthesis;
    if (!synth) {
      setVoiceReady(true); // text-only mode
      return;
    }

    let chosen = false;

    const pickVoice = () => {
      if (chosen) return;
      const voices = synth.getVoices();
      if (!voices.length) return;
      chosen = true;

      const english = voices.filter((v) => v.lang?.toLowerCase().startsWith("en"));
      const list = english.length ? english : voices;
      const has = (v, words) => words.some((w) => v.name.toLowerCase().includes(w));

      const female = list.find((v) => has(v, ["zira", "samantha", "female"]));
      const male = list.find((v) => has(v, ["david", "mark", "male"]));

      if (female) {
        voiceRef.current = female;
        setVoiceGender("female");
      } else if (male) {
        voiceRef.current = male;
        setVoiceGender("male");
      } else {
        voiceRef.current = list[0];
        setVoiceGender("female");
      }
      setVoiceReady(true);
    };

    pickVoice();
    synth.onvoiceschanged = pickVoice;

    // If no voices ever load, continue in text-only mode instead of freezing
    const fallback = setTimeout(() => {
      if (!chosen) {
        chosen = true;
        setVoiceReady(true);
      }
    }, 2000);

    return () => {
      clearTimeout(fallback);
      synth.onvoiceschanged = null;
    };
  }, []);

  // ---------------- Speak (always resolves, even on error/cancel) ----------------
  const speakText = (text) =>
    new Promise((resolve) => {
      setSubtitle(text);

      const synth = window.speechSynthesis;
      const voice = voiceRef.current;

      // No speech available: show subtitle long enough to read, then continue
      if (!synth || !voice) {
        setTimeout(() => {
          setSubtitle("");
          resolve();
        }, Math.min(6000, 1500 + text.length * 40));
        return;
      }

      synth.cancel();

      const myId = ++speakIdRef.current;
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.voice = voice;
      utterance.rate = 0.92;
      utterance.pitch = 1.05;
      utterance.volume = 1;

      let done = false;
      const finish = () => {
        if (done) return;
        done = true;

        // Only touch UI if no newer utterance has started
        if (myId === speakIdRef.current) {
          isAIPlayingRef.current = false;
          setIsAIPlaying(false);
          if (videoRef.current) {
            videoRef.current.pause();
            videoRef.current.currentTime = 0;
          }
          setTimeout(() => {
            if (myId === speakIdRef.current) setSubtitle("");
          }, 300);
        }
        resolve();
      };

      utterance.onstart = () => {
        isAIPlayingRef.current = true;
        setIsAIPlaying(true);
        stopMic(); // don't let the mic hear the AI
        videoRef.current?.play()?.catch(() => {});
      };
      utterance.onend = finish;
      utterance.onerror = finish; // cancel/interrupted/error must NOT hang the flow

      synth.speak(utterance);
    });

  // ---------------- Intro + question narration ----------------
  useEffect(() => {
    if (!voiceReady) return;

    let cancelled = false;

    const run = async () => {
      if (isIntroPhase) {
        await speakText(
          `Hi ${userName || "there"}, it's great to meet you today. I hope you're feeling confident and ready.`
        );
        if (cancelled) return;

        await speakText("I'll ask you a few questions. Just answer naturally, and take your time. Let's begin");
        if (cancelled) return;

        setIsIntroPhase(false);
        return;
      }

      if (!currentQuestion) return;

      await new Promise((r) => setTimeout(r, 800));
      if (cancelled) return;

      if (currentIndex === questions.length - 1) {
        await speakText("Alright, this one might be a bit more challenging.");
        if (cancelled) return;
      }

      await speakText(currentQuestion.question);
      if (cancelled) return;

      // Question fully asked: NOW the timer starts and the mic opens
      setQuestionReady(true);
      if (isMicOnRef.current) startMic();
    };

    run();

    return () => {
      cancelled = true;
      window.speechSynthesis?.cancel();
    };
  }, [voiceReady, isIntroPhase, currentIndex]);

  // ---------------- Countdown (only while the candidate can answer) ----------------
  const timerActive = questionReady && !feedback && !isSubmitting && timeLeft > 0;

  useEffect(() => {
    if (!timerActive) return;
    const id = setInterval(() => {
      setTimeLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [timerActive, currentIndex]);

  // ---------------- Speech recognition setup ----------------
  useEffect(() => {
    if (!SpeechRecognitionAPI) return;

    const recognition = new SpeechRecognitionAPI();
    recognition.lang = "en-US";
    recognition.continuous = true;
    recognition.interimResults = false;

    recognition.onresult = (event) => {
      let text = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          text += event.results[i][0].transcript + " ";
        }
      }
      text = text.trim();
      if (text) {
        setAnswer((prev) => (prev.trim() ? prev.trimEnd() + " " : "") + text);
      }
    };

    recognition.onerror = (event) => {
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        shouldListenRef.current = false;
        isMicOnRef.current = false;
        setIsMicOn(false);
        setMicError(
          "Microphone permission was denied. Allow mic access in the address bar, or type your answer."
        );
      }
      // "no-speech" / "aborted" are normal; onend restarts if we still want to listen
    };

    // Chrome stops continuous recognition after silence. Restart ONLY if we still want to listen.
    recognition.onend = () => {
      if (shouldListenRef.current) {
        try {
          recognition.start();
        } catch {
          // already running
        }
      }
    };

    recognitionRef.current = recognition;

    return () => {
      shouldListenRef.current = false;
      recognition.onend = null;
      try {
        recognition.abort();
      } catch {
        // ignore
      }
    };
  }, []);

  // ---------------- Submit ----------------
  const submitAnswer = async () => {
    if (isSubmitting || feedback) return;
    stopMic();
    setSubmitError("");
    setIsSubmitting(true);

    try {
      const result = await axios.post(
        ServerUrl + "/api/interview/submit-answer",
        {
          interviewId,
          questionIndex: currentIndex,
          answer: answer.trim(),
          timeTaken: currentQuestion.timeLimit - timeLeft,
        },
        { withCredentials: true }
      );

      setFeedback(result.data.feedback);
      setIsSubmitting(false);
      await speakText(result.data.feedback);
    } catch (error) {
      console.log(error);
      setSubmitError(
        error.response?.data?.message || "Could not submit your answer. Please try again."
      );
      setIsSubmitting(false);
    }
  };

  // Auto-submit when time runs out
  useEffect(() => {
    if (questionReady && timeLeft === 0 && !isSubmitting && !feedback) {
      submitAnswer();
    }
  }, [timeLeft, questionReady]);

  // ---------------- Finish / Next ----------------
  const finishInterview = async () => {
    stopMic();
    isMicOnRef.current = false;
    setIsMicOn(false);
    setFinishError("");
    setIsFinishing(true);

    try {
      const result = await axios.post(
        ServerUrl + "/api/interview/finish",
        { interviewId },
        { withCredentials: true }
      );
      onFinish(result.data);
    } catch (error) {
      console.log(error);
      setIsFinishing(false);
      setFinishError("Something went wrong while generating your report. Please try again.");
    }
  };

  const handleNext = async () => {
    if (isLastQuestion) {
      await finishInterview();
      return;
    }

    // Lock the current question first so nothing (timer/auto-submit) re-fires
    setQuestionReady(false);
    setAnswer("");
    setFeedback("");
    setSubmitError("");

    await speakText("Alright, lets move to the next question.");

    setTimeLeft(questions[currentIndex + 1].timeLimit || 60);
    setCurrentIndex(currentIndex + 1); // narration effect reads the question, then opens the mic
  };

  return (
    <div className='min-h-screen bg-linear-to-br from-emerald-50 via-white to-teal-100 flex items-center justify-center p-4 sm:p-6'>
      <div className='w-full max-w-350 min-h-[80vh] bg-white rounded-3xl shadow-2xl border border-gray-200 flex flex-col lg:flex-row overflow-hidden'>

        <div className='w-full lg:w-[35%] bg-white flex flex-col items-center p-6 space-y-4 border-r border-gray-200'>
          <div className='w-full max-w-md rounded-2xl overflow-hidden shadow-xl'>
            <video
              src={videoSource}
              key={videoSource}
              ref={videoRef}
              muted
              playsInline
              preload='auto'
              className='w-full h-auto object-cover'
            />
          </div>

          {subtitle && (
            <div className='w-full max-w-md bg-gray-50 border border-gray-200 rounded-xl p-4 shadow-sm'>
              <p className='text-gray-700 text-sm sm:text-base font-medium text-center leading-relaxed'>
                {subtitle}
              </p>
            </div>
          )}

          <div className='w-full max-w-md bg-white border border-gray-200 rounded-2xl shadow-md p-6 space-y-5'>
            <div className='flex justify-between items-center'>
              <span className="text-sm text-gray-500">Interview Status</span>
              {isAIPlaying && (
                <span className='text-sm font-semibold text-emerald-600'>AI Speaking</span>
              )}
            </div>

            <div className='h-px bg-gray-200'></div>

            <div className='flex justify-center'>
              <Timer timeLeft={timeLeft} totalTime={currentQuestion?.timeLimit} />
            </div>

            <div className='h-px bg-gray-200'></div>

            <div className='grid grid-cols-2 gap-6 text-center'>
              <div>
                <span className='text-2xl font-bold text-emerald-600'>{currentIndex + 1}</span>
                <br />
                <span className='text-xs text-gray-400'>Current Question</span>
              </div>

              <div>
                <span className='text-2xl font-bold text-emerald-600'>{questions.length}</span>
                <br />
                <span className='text-xs text-gray-400'>Total Questions</span>
              </div>
            </div>
          </div>
        </div>

        {!isIntroPhase && (
          <div className='flex-1 flex flex-col p-4 sm:p-6 md:p-8 relative'>
            <h2 className='text-xl sm:text-2xl font-bold text-emerald-600 mb-6'>
              AI Smart Interview
            </h2>

            <div className='relative mb-6 bg-gray-50 p-4 sm:p-6 rounded-2xl border border-gray-200 shadow-sm'>
              <p className='text-xs sm:text-sm text-gray-400 mb-2'>
                Question {currentIndex + 1} of {questions.length}
              </p>
              <div className='text-base sm:text-lg font-semibold text-gray-800 leading-relaxed'>
                {currentQuestion?.question}
              </div>

              <textarea
                placeholder='Type your answer here..........'
                onChange={(e) => setAnswer(e.target.value)}
                value={answer}
                disabled={isFinishing}
                className='w-full mt-4 bg-gray-100 p-4 sm:p-6 rounded-2xl resize-none outline-none border border-gray-200 focus:ring-2 focus:ring-emerald-500 transition text-gray-800 disabled:opacity-60'
              />

              {!SpeechRecognitionAPI && (
                <p className='text-xs text-amber-600 mt-2'>
                  Voice input isn't supported in this browser. Use Chrome or Edge, or type your answer.
                </p>
              )}
              {micError && <p className='text-xs text-red-500 mt-2'>{micError}</p>}
            </div>

            {submitError && (
              <div className='mb-4 bg-red-50 border border-red-200 text-red-600 text-sm p-4 rounded-xl'>
                {submitError}
              </div>
            )}

            {finishError && (
              <div className='mb-4 bg-red-50 border border-red-200 text-red-600 text-sm p-4 rounded-xl'>
                {finishError}
              </div>
            )}

            {!feedback ? (
              <div className='flex items-center gap-4 mt-6'>
                <motion.button
                  onClick={toggleMic}
                  disabled={isFinishing || !SpeechRecognitionAPI}
                  whileTap={{ scale: 0.95 }}
                  className="w-12 h-12 sm:w-14 flex items-center justify-center rounded-full bg-black text-white shadow-lg disabled:opacity-50">
                  {isMicOn ? <FaMicrophone size={20} /> : <FaMicrophoneSlash size={20} />}
                </motion.button>

                <motion.button
                  onClick={submitAnswer}
                  disabled={isSubmitting || isFinishing || !questionReady}
                  whileTap={{ scale: 0.95 }}
                  className='flex-1 bg-gradient-to-r from-emerald-600 to-teal-500 text-white py-3 sm:py-4 rounded-2xl shadow-lg hover:opacity-90 transition font-semibold disabled:bg-gray-500'>
                  {isSubmitting ? "Submitting..." : !questionReady ? "Listen to the question..." : "Submit Answer"}
                </motion.button>
              </div>
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className='mt-6 bg-emerald-50 border border-emerald-200 p-5 rounded-2xl shadow-sm'>
                <p className='text-emerald-700 font-medium mb-4'>{feedback}</p>
                <button
                  onClick={handleNext}
                  disabled={isFinishing}
                  className='w-full flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-600 to-teal-500 text-white py-3 rounded-xl shadow-md hover:opacity-90 transition disabled:opacity-60'>
                  {isFinishing
                    ? "Generating your report..."
                    : isLastQuestion
                      ? "Finish Interview"
                      : "Next Question"}
                  {!isFinishing && <BsArrowRight size={18} />}
                </button>
              </motion.div>
            )}
          </div>
        )}

      </div>
    </div>
  );
};

export default Step2Interview;