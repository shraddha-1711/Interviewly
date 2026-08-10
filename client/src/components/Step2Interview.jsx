// import React, { useState, useRef, useEffect } from 'react';
// import maleVideo from "../assets/Videos/male-ai.mp4";
// import femaleVideo from "../assets/Videos/female-ai.mp4";
// import Timer from './Timer';
// import { motion } from "motion/react";
// import { FaMicrophone, FaMicrophoneSlash } from 'react-icons/fa';
// import axios from "axios";
// import { ServerUrl } from '../App';
// import { BsArrowRight } from 'react-icons/bs';

// const Step2Interview = ({ interviewData, onFinish }) => {

//   const { interviewId, questions, userName } = interviewData;
//   const [isIntroPhase, setIsIntroPhase] = useState(true);
//   const [isMicOn, setIsMicOn] = useState(true);
//   const recognitionRef = useRef(null);
//   const [isAIPlaying, setIsAIPlaying] = useState(false);

//   const [currentIndex, setCurrentIndex] = useState(0);
//   const [answer, setAnswer] = useState("");
//   const [feedback, setFeedback] = useState("");
//   const [timeLeft, setTimeLeft] = useState(
//     questions[0]?.timeLimit || 60
//   );

//   const [selectedVoice, setSelectedVoice] = useState(null);
//   const [isSubmitting, setIsSubmitting] = useState(false);
//   const [isFinishing, setIsFinishing] = useState(false);
//   const [finishError, setFinishError] = useState("");
//   const [voiceGender, setVoiceGender] = useState("female");
//   const [subtitle, setSubtitle] = useState("");

//   const videoRef = useRef(null);

//   const currentQuestion = questions[currentIndex];
//   const isLastQuestion = currentIndex + 1 >= questions.length;

//   // ---- Load a voice for speech synthesis ----
//   useEffect(() => {
//     const loadVoices = () => {
//       const voices = window.speechSynthesis.getVoices();
//       if (!voices.length) return;

//       const femaleVoice = voices.find(v =>
//         v.name.toLowerCase().includes("zira") ||
//         v.name.toLowerCase().includes("samantha") ||
//         v.name.toLowerCase().includes("female")
//       );

//       if (femaleVoice) {
//         setSelectedVoice(femaleVoice);
//         setVoiceGender("female");
//         return;
//       }

//       const maleVoice = voices.find(v =>
//         v.name.toLowerCase().includes("david") ||
//         v.name.toLowerCase().includes("mark") ||
//         v.name.toLowerCase().includes("male")
//       );

//       if (maleVoice) {
//         setSelectedVoice(maleVoice);
//         setVoiceGender("male");
//         return;
//       }

//       // Fallback: no named male/female voice found, use whatever voice
//       // is first available. We can't reliably infer gender from an
//       // unnamed voice, so we default to "female" intentionally.
//       setSelectedVoice(voices[0]);
//       setVoiceGender("female");
//     };

//     loadVoices();
//     window.speechSynthesis.onvoiceschanged = loadVoices;
//   }, []);

//   const videoSource = voiceGender === "male" ? maleVideo : femaleVideo;

//   const speakText = (text) => {
//     return new Promise((resolve) => {
//       if (!window.speechSynthesis || !selectedVoice) {
//         resolve();
//         return;
//       }

//       window.speechSynthesis.cancel();

//       const humanText = text
//         .replace(/,/g, ",...........")
//         .replace(/\./g, ". ....");

//       const utterance = new SpeechSynthesisUtterance(humanText);

//       utterance.voice = selectedVoice;
//       utterance.rate = 0.92;
//       utterance.pitch = 1.05;
//       utterance.volume = 1;

//       utterance.onstart = () => {
//         setIsAIPlaying(true);
//         videoRef.current?.play();
//       };

//       utterance.onend = () => {
//         if (videoRef.current) {
//           videoRef.current.pause();
//           videoRef.current.currentTime = 0;
//         }
//         setIsAIPlaying(false);

//         // Don't auto-start the mic while we're still in the intro
//         // narration — only start listening once an actual question
//         // has been asked.
//         if (isMicOn && !isIntroPhase) {
//           startMic();
//         }

//         setTimeout(() => {
//           setSubtitle("");
//           resolve();
//         }, 300);
//       };

//       setSubtitle(text);
//       window.speechSynthesis.speak(utterance);
//     });
//   };

//   // ---- Intro + question narration flow ----
//   useEffect(() => {
//     if (!selectedVoice) {
//       return;
//     }
//     const runIntro = async () => {
//       if (isIntroPhase) {
//         await speakText(
//           `Hi ${userName}, it's great to meet you today. I hope you're feeling confident and ready.`
//         );

//         await speakText(
//           "I'll ask you a few questions. Just answer naturally, and take your time. Let's begin"
//         );

//         setIsIntroPhase(false);
//       } else if (currentQuestion) {
//         await new Promise(r => setTimeout(r, 800));

//         if (currentIndex === questions.length - 1) {
//           await speakText("Alright, this one might be a bit more challenging.");
//         }

//         await speakText(currentQuestion.question);
//       }
//     };

//     runIntro();
//   }, [selectedVoice, isIntroPhase, currentIndex]);

//   // ---- Countdown timer ----
//   useEffect(() => {
//     if (isIntroPhase) return;
//     if (!currentQuestion) return;

//     const timer = setInterval(() => {
//       setTimeLeft((prev) => {
//         if (prev <= 1) {
//           clearInterval(timer);
//           return 0;
//         }
//         return prev - 1;
//       });
//     }, 1000);

//     return () => clearInterval(timer);
//   }, [isIntroPhase, currentIndex]);

//   // ---- Reset timer whenever the question changes ----
//   useEffect(() => {
//     if (!isIntroPhase && currentQuestion) {
//       setTimeLeft(currentQuestion.timeLimit || 60);
//     }
//   }, [currentIndex]);

//   // ---- Speech recognition setup ----
//   useEffect(() => {
//     if (!("webkitSpeechRecognition" in window)) return;

//     const recognition = new window.webkitSpeechRecognition();
//     recognition.lang = "en-US";
//     recognition.continuous = true;
//     recognition.interimResults = false;

//     recognition.onresult = (event) => {
//       const transcript =
//         event.results[event.results.length - 1][0].transcript;
//       setAnswer((prev) => prev + " " + transcript);
//     };
//     recognitionRef.current = recognition;
//   }, []);

//   const startMic = () => {
//     if (recognitionRef.current && !isAIPlaying) {
//       try {
//         recognitionRef.current.start();
//       } catch (error) {
//         // recognition may already be running; ignore
//       }
//     }
//   };

//   const stopMic = () => {
//     if (recognitionRef.current) {
//       recognitionRef.current.stop();
//     }
//   };

//   const toggleMic = () => {
//     if (isMicOn) {
//       stopMic();
//       setIsMicOn(false);
//     } else {
//       startMic();
//       setIsMicOn(true);
//     }
//   };

//   const submitAnswer = async () => {
//     if (isSubmitting) return;
//     stopMic();
//     setIsSubmitting(true);

//     try {
//       const result = await axios.post(ServerUrl + "/api/interview/submit-answer", {
//         interviewId,
//         questionIndex: currentIndex,
//         answer,
//         timeTaken: currentQuestion.timeLimit - timeLeft,
//       }, { withCredentials: true });

//       setFeedback(result.data.feedback);
//       await speakText(result.data.feedback);
//       setIsSubmitting(false);
//     } catch (error) {
//       console.log(error);
//       setIsSubmitting(false);
//     }
//   };

//   const finishInterview = async () => {
//     stopMic();
//     setIsMicOn(false);
//     setFinishError("");
//     setIsFinishing(true);

//     try {
//       const result = await axios.post(ServerUrl + "/api/interview/finish", {
//         interviewId
//       }, { withCredentials: true });

//       onFinish(result.data);
//       // Note: don't clear isFinishing here — parent is about to unmount
//       // this component by switching steps, so there's no need and no
//       // risk of a flash back to the answer UI.
//     } catch (error) {
//       console.log(error);
//       setIsFinishing(false);
//       setFinishError(
//         "Something went wrong while generating your report. Please try again."
//       );
//     }
//   };

//   const handleNext = async () => {
//     // Check whether this was the last question BEFORE touching any
//     // state — clearing answer/feedback first was causing the UI to
//     // flash back into the "answer this question" view on the final
//     // question, right when the user expected a results screen.
//     if (isLastQuestion) {
//       await finishInterview();
//       return;
//     }

//     setAnswer("");
//     setFeedback("");

//     await speakText("Alright, lets move to the next question.");

//     setCurrentIndex(currentIndex + 1);
//     setTimeout(() => {
//       if (isMicOn) startMic();
//     }, 500);
//   };

//   // ---- Auto-submit when time runs out ----
//   useEffect(() => {
//     if (isIntroPhase) return;
//     if (!currentQuestion) return;

//     if (timeLeft === 0 && !isSubmitting && !feedback) {
//       submitAnswer();
//     }
//   }, [timeLeft]);

//   // ---- Cleanup on unmount ----
//   useEffect(() => {
//     return () => {
//       if (recognitionRef.current) {
//         recognitionRef.current.stop();
//         recognitionRef.current.abort();
//       }
//       window.speechSynthesis.cancel();
//     };
//   }, []);

//   return (
//     <div className='min-h-screen bg-linear-to-br from-emerald-50 via-white to-teal-100 flex items-center justify-center p-4 sm:p-6'>
//       <div className='w-full max-w-350 min-h-[80vh] bg-white rounded-3xl shadow-2xl border border-gray-200 flex flex-col lg:flex-row overflow-hidden'>

//         <div className='w-full lg:w-[35%] bg-white flex flex-col items-center p-6 space-y-4 border-r border-gray-200'>
//           <div className='w-full max-w-md rounded-2xl overflow-hidden shadow-xl'>
//             <video
//               src={videoSource}
//               key={videoSource}
//               ref={videoRef}
//               muted
//               playsInline
//               preload='auto'
//               className='w-full h-auto object-cover'
//             />
//           </div>

//           {subtitle && (
//             <div className='w-full max-w-md bg-gray-50 border border-gray-200 rounded-xl p-4 shadow-sm'>
//               <p className='text-gray-700 text-sm sm:text-base font-medium text-center leading-relaxed'>
//                 {subtitle}
//               </p>
//             </div>
//           )}

//           <div className='w-full max-w-md bg-white border border-gray-200 rounded-2xl shadow-md p-6 space-y-5'>
//             <div className='flex justify-between items-center'>
//               <span className="text-sm text-gray-500">
//                 Interview Status
//               </span>
//               {isAIPlaying && (
//                 <span className='text-sm font-semibold text-emerald-600'>
//                   AI Speaking
//                 </span>
//               )}
//             </div>

//             <div className='h-px bg-gray-200'></div>

//             <div className='flex justify-center'>
//               <Timer timeLeft={timeLeft} totalTime={currentQuestion?.timeLimit} />
//             </div>

//             <div className='h-px bg-gray-200'></div>

//             <div className='grid grid-cols-2 gap-6 text-center'>
//               <div>
//                 <span className='text-2xl font-bold text-emerald-600'>{currentIndex + 1}</span>
//                 <br />
//                 <span className='text-xs text-gray-400'>Current Question</span>
//               </div>

//               <div>
//                 <span className='text-2xl font-bold text-emerald-600'>{questions.length}</span>
//                 <br />
//                 <span className='text-xs text-gray-400'>Total Questions</span>
//               </div>
//             </div>
//           </div>
//         </div>

//         {!isIntroPhase && (
//           <div className='flex-1 flex flex-col p-4 sm:p-6 md:p-8 relative'>
//             <h2 className='text-xl sm:text-2xl font-bold text-emerald-600 mb-6'>
//               AI Smart Interview
//             </h2>

//             <div className='relative mb-6 bg-gray-50 p-4 sm:p-6 rounded-2xl border border-gray-200 shadow-sm'>
//               <p className='text-xs sm:text-sm text-gray-400 mb-2'>
//                 Question {currentIndex + 1} of {questions.length}
//               </p>
//               <div className='text-base sm:text-lg font-semibold text-gray-800 leading-relaxed'>
//                 {currentQuestion?.question}
//               </div>

//               <textarea
//                 placeholder='Type your answer here..........'
//                 onChange={(e) => setAnswer(e.target.value)}
//                 value={answer}
//                 disabled={isFinishing}
//                 className='w-full mt-4 bg-gray-100 p-4 sm:p-6 rounded-2xl resize-none outline-none border border-gray-200 focus:ring-2 focus:ring-emerald-500 transition text-gray-800 disabled:opacity-60'
//               />
//             </div>

//             {finishError && (
//               <div className='mb-4 bg-red-50 border border-red-200 text-red-600 text-sm p-4 rounded-xl'>
//                 {finishError}
//               </div>
//             )}

//             {!feedback ? (
//               <div className='flex items-center gap-4 mt-6'>
//                 <motion.button
//                   onClick={toggleMic}
//                   disabled={isFinishing}
//                   whileTap={{ scale: 0.95 }}
//                   className="w-12 h-12 sm:w-14 flex items-center justify-center rounded-full bg-black text-white shadow-lg disabled:opacity-50">
//                   {isMicOn ? <FaMicrophone size={20} /> : <FaMicrophoneSlash size={20} />}
//                 </motion.button>

//                 <motion.button
//                   onClick={submitAnswer}
//                   disabled={isSubmitting || isFinishing}
//                   whileTap={{ scale: 0.95 }}
//                   className='flex-1 bg-gradient-to-r from-emerald-600 to-teal-500 text-white py-3 sm:py-4 rounded-2xl shadow-lg hover:opacity-90 transition font-semibold disabled:bg-gray-500'>
//                   {isSubmitting ? "Submitting" : "Submit Answer"}
//                 </motion.button>
//               </div>
//             ) : (
//               <motion.div
//                 initial={{ opacity: 0 }}
//                 animate={{ opacity: 1 }}
//                 className='mt-6 bg-emerald-50 border border-emerald-200 p-5 rounded-2xl shadow-sm'>
//                 <p className='text-emerald-700 font-medium mb-4'>{feedback}</p>
//                 <button
//                   onClick={handleNext}
//                   disabled={isFinishing}
//                   className='w-full flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-600 to-teal-500 text-white py-3 rounded-xl shadow-md hover:opacity-90 transition disabled:opacity-60'>
//                   {isFinishing
//                     ? "Generating your report..."
//                     : isLastQuestion
//                       ? "Finish Interview"
//                       : "Next Question"}
//                   {!isFinishing && <BsArrowRight size={18} />}
//                 </button>
//               </motion.div>
//             )}
//           </div>
//         )}

//       </div>
//     </div>
//   );
// };

// export default Step2Interview;
// import React, { useState, useRef, useEffect } from 'react';
// import maleVideo from "../assets/Videos/male-ai.mp4";
// import femaleVideo from "../assets/Videos/female-ai.mp4";
// import Timer from './Timer';
// import { motion } from "motion/react";
// import { FaMicrophone, FaMicrophoneSlash } from 'react-icons/fa';
// import axios from "axios";
// import { ServerUrl } from '../App';
// import { BsArrowRight } from 'react-icons/bs';

// const Step2Interview = ({ interviewData, onFinish }) => {

//   const { interviewId, questions, userName } = interviewData;
//   const [isIntroPhase, setIsIntroPhase] = useState(true);
//   const [isMicOn, setIsMicOn] = useState(true);
//   const recognitionRef = useRef(null);
//   const [isAIPlaying, setIsAIPlaying] = useState(false);

//   const [currentIndex, setCurrentIndex] = useState(0);
//   const [answer, setAnswer] = useState("");
//   const [feedback, setFeedback] = useState("");
//   const [timeLeft, setTimeLeft] = useState(
//     questions[0]?.timeLimit || 60
//   );

//   const [selectedVoice, setSelectedVoice] = useState(null);
//   const [isSubmitting, setIsSubmitting] = useState(false);
//   const [isFinishing, setIsFinishing] = useState(false);
//   const [finishError, setFinishError] = useState("");
//   const [voiceGender, setVoiceGender] = useState("female");
//   const [subtitle, setSubtitle] = useState("");

//   const videoRef = useRef(null);

//   const currentQuestion = questions[currentIndex];
//   const isLastQuestion = currentIndex + 1 >= questions.length;

//   // ---- Load a voice for speech synthesis ----
//   useEffect(() => {
//     const loadVoices = () => {
//       const voices = window.speechSynthesis.getVoices();
//       if (!voices.length) return;

//       const femaleVoice = voices.find(v =>
//         v.name.toLowerCase().includes("zira") ||
//         v.name.toLowerCase().includes("samantha") ||
//         v.name.toLowerCase().includes("female")
//       );

//       if (femaleVoice) {
//         setSelectedVoice(femaleVoice);
//         setVoiceGender("female");
//         return;
//       }

//       const maleVoice = voices.find(v =>
//         v.name.toLowerCase().includes("david") ||
//         v.name.toLowerCase().includes("mark") ||
//         v.name.toLowerCase().includes("male")
//       );

//       if (maleVoice) {
//         setSelectedVoice(maleVoice);
//         setVoiceGender("male");
//         return;
//       }

//       // Fallback: no named male/female voice found, use whatever voice
//       // is first available. We can't reliably infer gender from an
//       // unnamed voice, so we default to "female" intentionally.
//       setSelectedVoice(voices[0]);
//       setVoiceGender("female");
//     };

//     loadVoices();
//     window.speechSynthesis.onvoiceschanged = loadVoices;
//   }, []);

//   const videoSource = voiceGender === "male" ? maleVideo : femaleVideo;

//   const speakText = (text) => {
//     return new Promise((resolve) => {
//       if (!window.speechSynthesis || !selectedVoice) {
//         resolve();
//         return;
//       }

//       window.speechSynthesis.cancel();

//       const humanText = text
//         .replace(/,/g, ",...........")
//         .replace(/\./g, ". ....");

//       const utterance = new SpeechSynthesisUtterance(humanText);

//       utterance.voice = selectedVoice;
//       utterance.rate = 0.92;
//       utterance.pitch = 1.05;
//       utterance.volume = 1;

//       utterance.onstart = () => {
//         setIsAIPlaying(true);
//         videoRef.current?.play();
//       };

//       utterance.onend = () => {
//         if (videoRef.current) {
//           videoRef.current.pause();
//           videoRef.current.currentTime = 0;
//         }
//         setIsAIPlaying(false);

//         // Don't auto-start the mic while we're still in the intro
//         // narration — only start listening once an actual question
//         // has been asked.
//         if (isMicOn && !isIntroPhase) {
//           startMic();
//         }

//         setTimeout(() => {
//           setSubtitle("");
//           resolve();
//         }, 300);
//       };

//       setSubtitle(text);
//       window.speechSynthesis.speak(utterance);
//     });
//   };

//   // ---- Intro + question narration flow ----
//   useEffect(() => {
//     if (!selectedVoice) {
//       return;
//     }
//     const runIntro = async () => {
//       if (isIntroPhase) {
//         await speakText(
//           `Hi ${userName}, it's great to meet you today. I hope you're feeling confident and ready.`
//         );

//         await speakText(
//           "I'll ask you a few questions. Just answer naturally, and take your time. Let's begin"
//         );

//         setIsIntroPhase(false);
//       } else if (currentQuestion) {
//         await new Promise(r => setTimeout(r, 800));

//         if (currentIndex === questions.length - 1) {
//           await speakText("Alright, this one might be a bit more challenging.");
//         }

//         await speakText(currentQuestion.question);
//       }
//     };

//     runIntro();
//   }, [selectedVoice, isIntroPhase, currentIndex]);

//   // ---- Countdown timer ----
//   useEffect(() => {
//     if (isIntroPhase) return;
//     if (!currentQuestion) return;

//     const timer = setInterval(() => {
//       setTimeLeft((prev) => {
//         if (prev <= 1) {
//           clearInterval(timer);
//           return 0;
//         }
//         return prev - 1;
//       });
//     }, 1000);

//     return () => clearInterval(timer);
//   }, [isIntroPhase, currentIndex]);

//   // ---- Reset timer whenever the question changes ----
//   useEffect(() => {
//     if (!isIntroPhase && currentQuestion) {
//       setTimeLeft(currentQuestion.timeLimit || 60);
//     }
//   }, [currentIndex]);

//   // ---- Speech recognition setup ----
//   const isMicOnRef = useRef(isMicOn);
//   useEffect(() => { isMicOnRef.current = isMicOn; }, [isMicOn]);

//   useEffect(() => {
//     if (!("webkitSpeechRecognition" in window)) {
//       console.error(
//         "Speech recognition is not supported in this browser. Use Chrome or Edge."
//       );
//       return;
//     }

//     const recognition = new window.webkitSpeechRecognition();
//     recognition.lang = "en-US";
//     recognition.continuous = true;
//     recognition.interimResults = false;

//     recognition.onresult = (event) => {
//       const transcript =
//         event.results[event.results.length - 1][0].transcript;
//       setAnswer((prev) => prev + " " + transcript);
//     };

//     // Surface errors instead of silently failing
//     recognition.onerror = (event) => {
//       console.error("Speech recognition error:", event.error);
//       if (event.error === "not-allowed" || event.error === "service-not-allowed") {
//         console.error(
//           "Microphone permission was denied. Click the padlock icon in the address bar and allow microphone access, then reload."
//         );
//       }
//     };

//     // continuous mode still stops on silence/network hiccups — restart it
//     // automatically if the user hasn't manually turned the mic off
//     recognition.onend = () => {
//       if (isMicOnRef.current) {
//         try {
//           recognition.start();
//         } catch (error) {
//           // already running; ignore
//         }
//       }
//     };

//     recognitionRef.current = recognition;
//   }, []);

//   const startMic = () => {
//     if (recognitionRef.current && !isAIPlaying) {
//       try {
//         recognitionRef.current.start();
//       } catch (error) {
//         console.error("Could not start mic:", error);
//       }
//     }
//   };

//   const stopMic = () => {
//     if (recognitionRef.current) {
//       recognitionRef.current.stop();
//     }
//   };

//   const toggleMic = () => {
//     if (isMicOn) {
//       stopMic();
//       setIsMicOn(false);
//     } else {
//       startMic();
//       setIsMicOn(true);
//     }
//   };

//   const submitAnswer = async () => {
//     if (isSubmitting) return;
//     stopMic();
//     setIsSubmitting(true);

//     try {
//       const result = await axios.post(ServerUrl + "/api/interview/submit-answer", {
//         interviewId,
//         questionIndex: currentIndex,
//         answer,
//         timeTaken: currentQuestion.timeLimit - timeLeft,
//       }, { withCredentials: true });

//       setFeedback(result.data.feedback);
//       await speakText(result.data.feedback);
//       setIsSubmitting(false);
//     } catch (error) {
//       console.log(error);
//       setIsSubmitting(false);
//     }
//   };

//   const finishInterview = async () => {
//     stopMic();
//     setIsMicOn(false);
//     setFinishError("");
//     setIsFinishing(true);

//     try {
//       const result = await axios.post(ServerUrl + "/api/interview/finish", {
//         interviewId
//       }, { withCredentials: true });

//       onFinish(result.data);
//       // Note: don't clear isFinishing here — parent is about to unmount
//       // this component by switching steps, so there's no need and no
//       // risk of a flash back to the answer UI.
//     } catch (error) {
//       console.log(error);
//       setIsFinishing(false);
//       setFinishError(
//         "Something went wrong while generating your report. Please try again."
//       );
//     }
//   };

//   const handleNext = async () => {
//     // Check whether this was the last question BEFORE touching any
//     // state — clearing answer/feedback first was causing the UI to
//     // flash back into the "answer this question" view on the final
//     // question, right when the user expected a results screen.
//     if (isLastQuestion) {
//       await finishInterview();
//       return;
//     }

//     setAnswer("");
//     setFeedback("");

//     await speakText("Alright, lets move to the next question.");

//     setCurrentIndex(currentIndex + 1);
//     setTimeout(() => {
//       if (isMicOn) startMic();
//     }, 500);
//   };

//   // ---- Auto-submit when time runs out ----
//   useEffect(() => {
//     if (isIntroPhase) return;
//     if (!currentQuestion) return;

//     if (timeLeft === 0 && !isSubmitting && !feedback) {
//       submitAnswer();
//     }
//   }, [timeLeft]);

//   // ---- Cleanup on unmount ----
//   useEffect(() => {
//     return () => {
//       if (recognitionRef.current) {
//         recognitionRef.current.stop();
//         recognitionRef.current.abort();
//       }
//       window.speechSynthesis.cancel();
//     };
//   }, []);

//   return (
//     <div className='min-h-screen bg-linear-to-br from-emerald-50 via-white to-teal-100 flex items-center justify-center p-4 sm:p-6'>
//       <div className='w-full max-w-350 min-h-[80vh] bg-white rounded-3xl shadow-2xl border border-gray-200 flex flex-col lg:flex-row overflow-hidden'>

//         <div className='w-full lg:w-[35%] bg-white flex flex-col items-center p-6 space-y-4 border-r border-gray-200'>
//           <div className='w-full max-w-md rounded-2xl overflow-hidden shadow-xl'>
//             <video
//               src={videoSource}
//               key={videoSource}
//               ref={videoRef}
//               muted
//               playsInline
//               preload='auto'
//               className='w-full h-auto object-cover'
//             />
//           </div>

//           {subtitle && (
//             <div className='w-full max-w-md bg-gray-50 border border-gray-200 rounded-xl p-4 shadow-sm'>
//               <p className='text-gray-700 text-sm sm:text-base font-medium text-center leading-relaxed'>
//                 {subtitle}
//               </p>
//             </div>
//           )}

//           <div className='w-full max-w-md bg-white border border-gray-200 rounded-2xl shadow-md p-6 space-y-5'>
//             <div className='flex justify-between items-center'>
//               <span className="text-sm text-gray-500">
//                 Interview Status
//               </span>
//               {isAIPlaying && (
//                 <span className='text-sm font-semibold text-emerald-600'>
//                   AI Speaking
//                 </span>
//               )}
//             </div>

//             <div className='h-px bg-gray-200'></div>

//             <div className='flex justify-center'>
//               <Timer timeLeft={timeLeft} totalTime={currentQuestion?.timeLimit} />
//             </div>

//             <div className='h-px bg-gray-200'></div>

//             <div className='grid grid-cols-2 gap-6 text-center'>
//               <div>
//                 <span className='text-2xl font-bold text-emerald-600'>{currentIndex + 1}</span>
//                 <br />
//                 <span className='text-xs text-gray-400'>Current Question</span>
//               </div>

//               <div>
//                 <span className='text-2xl font-bold text-emerald-600'>{questions.length}</span>
//                 <br />
//                 <span className='text-xs text-gray-400'>Total Questions</span>
//               </div>
//             </div>
//           </div>
//         </div>

//         {!isIntroPhase && (
//           <div className='flex-1 flex flex-col p-4 sm:p-6 md:p-8 relative'>
//             <h2 className='text-xl sm:text-2xl font-bold text-emerald-600 mb-6'>
//               AI Smart Interview
//             </h2>

//             <div className='relative mb-6 bg-gray-50 p-4 sm:p-6 rounded-2xl border border-gray-200 shadow-sm'>
//               <p className='text-xs sm:text-sm text-gray-400 mb-2'>
//                 Question {currentIndex + 1} of {questions.length}
//               </p>
//               <div className='text-base sm:text-lg font-semibold text-gray-800 leading-relaxed'>
//                 {currentQuestion?.question}
//               </div>

//               <textarea
//                 placeholder='Type your answer here..........'
//                 onChange={(e) => setAnswer(e.target.value)}
//                 value={answer}
//                 disabled={isFinishing}
//                 className='w-full mt-4 bg-gray-100 p-4 sm:p-6 rounded-2xl resize-none outline-none border border-gray-200 focus:ring-2 focus:ring-emerald-500 transition text-gray-800 disabled:opacity-60'
//               />
//             </div>

//             {finishError && (
//               <div className='mb-4 bg-red-50 border border-red-200 text-red-600 text-sm p-4 rounded-xl'>
//                 {finishError}
//               </div>
//             )}

//             {!feedback ? (
//               <div className='flex items-center gap-4 mt-6'>
//                 <motion.button
//                   onClick={toggleMic}
//                   disabled={isFinishing}
//                   whileTap={{ scale: 0.95 }}
//                   className="w-12 h-12 sm:w-14 flex items-center justify-center rounded-full bg-black text-white shadow-lg disabled:opacity-50">
//                   {isMicOn ? <FaMicrophone size={20} /> : <FaMicrophoneSlash size={20} />}
//                 </motion.button>

//                 <motion.button
//                   onClick={submitAnswer}
//                   disabled={isSubmitting || isFinishing}
//                   whileTap={{ scale: 0.95 }}
//                   className='flex-1 bg-gradient-to-r from-emerald-600 to-teal-500 text-white py-3 sm:py-4 rounded-2xl shadow-lg hover:opacity-90 transition font-semibold disabled:bg-gray-500'>
//                   {isSubmitting ? "Submitting" : "Submit Answer"}
//                 </motion.button>
//               </div>
//             ) : (
//               <motion.div
//                 initial={{ opacity: 0 }}
//                 animate={{ opacity: 1 }}
//                 className='mt-6 bg-emerald-50 border border-emerald-200 p-5 rounded-2xl shadow-sm'>
//                 <p className='text-emerald-700 font-medium mb-4'>{feedback}</p>
//                 <button
//                   onClick={handleNext}
//                   disabled={isFinishing}
//                   className='w-full flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-600 to-teal-500 text-white py-3 rounded-xl shadow-md hover:opacity-90 transition disabled:opacity-60'>
//                   {isFinishing
//                     ? "Generating your report..."
//                     : isLastQuestion
//                       ? "Finish Interview"
//                       : "Next Question"}
//                   {!isFinishing && <BsArrowRight size={18} />}
//                 </button>
//               </motion.div>
//             )}
//           </div>
//         )}

//       </div>
//     </div>
//   );
// };

// export default Step2Interview;
import React, { useState, useRef, useEffect } from 'react';
import maleVideo from "../assets/Videos/male-ai.mp4";
import femaleVideo from "../assets/Videos/female-ai.mp4";
import Timer from './Timer';
import { motion } from "motion/react";
import { FaMicrophone, FaMicrophoneSlash } from 'react-icons/fa';
import axios from "axios";
import { ServerUrl } from '../App';
import { BsArrowRight } from 'react-icons/bs';

const Step2Interview = ({ interviewData, onFinish }) => {

  const { interviewId, questions, userName } = interviewData;
  const [isIntroPhase, setIsIntroPhase] = useState(true);
  const [isMicOn, setIsMicOn] = useState(true);
  const recognitionRef = useRef(null);
  const [isAIPlaying, setIsAIPlaying] = useState(false);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState("");
  const [timeLeft, setTimeLeft] = useState(
    questions[0]?.timeLimit || 60
  );

  const [selectedVoice, setSelectedVoice] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isFinishing, setIsFinishing] = useState(false);
  const [finishError, setFinishError] = useState("");
  const [voiceGender, setVoiceGender] = useState("female");
  const [subtitle, setSubtitle] = useState("");

  const videoRef = useRef(null);

  const currentQuestion = questions[currentIndex];
  const isLastQuestion = currentIndex + 1 >= questions.length;

  // ---- Load a voice for speech synthesis ----
  useEffect(() => {
    const loadVoices = () => {
      const voices = window.speechSynthesis.getVoices();
      if (!voices.length) return;

      const femaleVoice = voices.find(v =>
        v.name.toLowerCase().includes("zira") ||
        v.name.toLowerCase().includes("samantha") ||
        v.name.toLowerCase().includes("female")
      );

      if (femaleVoice) {
        setSelectedVoice(femaleVoice);
        setVoiceGender("female");
        return;
      }

      const maleVoice = voices.find(v =>
        v.name.toLowerCase().includes("david") ||
        v.name.toLowerCase().includes("mark") ||
        v.name.toLowerCase().includes("male")
      );

      if (maleVoice) {
        setSelectedVoice(maleVoice);
        setVoiceGender("male");
        return;
      }

      // Fallback: no named male/female voice found, use whatever voice
      // is first available. We can't reliably infer gender from an
      // unnamed voice, so we default to "female" intentionally.
      setSelectedVoice(voices[0]);
      setVoiceGender("female");
    };

    loadVoices();
    window.speechSynthesis.onvoiceschanged = loadVoices;
  }, []);

  const videoSource = voiceGender === "male" ? maleVideo : femaleVideo;

  const speakText = (text) => {
    return new Promise((resolve) => {
      if (!window.speechSynthesis || !selectedVoice) {
        resolve();
        return;
      }

      window.speechSynthesis.cancel();

      const humanText = text
        .replace(/,/g, ",...........")
        .replace(/\./g, ". ....");

      const utterance = new SpeechSynthesisUtterance(humanText);

      utterance.voice = selectedVoice;
      utterance.rate = 0.92;
      utterance.pitch = 1.05;
      utterance.volume = 1;

      utterance.onstart = () => {
        setIsAIPlaying(true);
        // Make sure we're not still listening while the AI talks —
        // otherwise the mic picks up the AI's own voice as your answer.
        stopMic();
        videoRef.current?.play();
      };

      utterance.onend = () => {
        if (videoRef.current) {
          videoRef.current.pause();
          videoRef.current.currentTime = 0;
        }
        setIsAIPlaying(false);

        // Don't auto-start the mic while we're still in the intro
        // narration — only start listening once an actual question
        // has been asked.
        if (isMicOn && !isIntroPhase) {
          startMic();
        }

        setTimeout(() => {
          setSubtitle("");
          resolve();
        }, 300);
      };

      setSubtitle(text);
      window.speechSynthesis.speak(utterance);
    });
  };

  // ---- Intro + question narration flow ----
  useEffect(() => {
    if (!selectedVoice) {
      return;
    }
    const runIntro = async () => {
      if (isIntroPhase) {
        await speakText(
          `Hi ${userName}, it's great to meet you today. I hope you're feeling confident and ready.`
        );

        await speakText(
          "I'll ask you a few questions. Just answer naturally, and take your time. Let's begin"
        );

        setIsIntroPhase(false);
      } else if (currentQuestion) {
        await new Promise(r => setTimeout(r, 800));

        if (currentIndex === questions.length - 1) {
          await speakText("Alright, this one might be a bit more challenging.");
        }

        await speakText(currentQuestion.question);
      }
    };

    runIntro();
  }, [selectedVoice, isIntroPhase, currentIndex]);

  // ---- Countdown timer ----
  useEffect(() => {
    if (isIntroPhase) return;
    if (!currentQuestion) return;

    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isIntroPhase, currentIndex]);

  // ---- Reset timer whenever the question changes ----
  useEffect(() => {
    if (!isIntroPhase && currentQuestion) {
      setTimeLeft(currentQuestion.timeLimit || 60);
    }
  }, [currentIndex]);

  // ---- Speech recognition setup ----
  const isMicOnRef = useRef(isMicOn);
  useEffect(() => { isMicOnRef.current = isMicOn; }, [isMicOn]);

  const isAIPlayingRef = useRef(isAIPlaying);
  useEffect(() => { isAIPlayingRef.current = isAIPlaying; }, [isAIPlaying]);

  const isIntroPhaseRef = useRef(isIntroPhase);
  useEffect(() => { isIntroPhaseRef.current = isIntroPhase; }, [isIntroPhase]);

  useEffect(() => {
    if (!("webkitSpeechRecognition" in window)) {
      console.error(
        "Speech recognition is not supported in this browser. Use Chrome or Edge."
      );
      return;
    }

    const recognition = new window.webkitSpeechRecognition();
    recognition.lang = "en-US";
    recognition.continuous = true;
    recognition.interimResults = false;

    recognition.onresult = (event) => {
      const transcript =
        event.results[event.results.length - 1][0].transcript;
      setAnswer((prev) => prev + " " + transcript);
    };

    // Surface errors instead of silently failing
    recognition.onerror = (event) => {
      console.error("Speech recognition error:", event.error);
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        console.error(
          "Microphone permission was denied. Click the padlock icon in the address bar and allow microphone access, then reload."
        );
      }
    };

    // continuous mode still stops on silence/network hiccups — restart it
    // automatically, but ONLY if the user wants the mic on AND the AI
    // isn't currently talking AND we're not in the intro narration.
    // Without these checks, this would restart the mic even right after
    // we intentionally stopped it for AI narration.
    recognition.onend = () => {
      if (isMicOnRef.current && !isAIPlayingRef.current && !isIntroPhaseRef.current) {
        try {
          recognition.start();
        } catch (error) {
          // already running; ignore
        }
      }
    };

    recognitionRef.current = recognition;
  }, []);

  const startMic = () => {
    if (recognitionRef.current && !isAIPlaying) {
      try {
        recognitionRef.current.start();
      } catch (error) {
        console.error("Could not start mic:", error);
      }
    }
  };

  const stopMic = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
  };

  const toggleMic = () => {
    if (isMicOn) {
      stopMic();
      setIsMicOn(false);
    } else {
      startMic();
      setIsMicOn(true);
    }
  };

  const submitAnswer = async () => {
    if (isSubmitting) return;
    stopMic();
    setIsSubmitting(true);

    try {
      const result = await axios.post(ServerUrl + "/api/interview/submit-answer", {
        interviewId,
        questionIndex: currentIndex,
        answer,
        timeTaken: currentQuestion.timeLimit - timeLeft,
      }, { withCredentials: true });

      setFeedback(result.data.feedback);
      await speakText(result.data.feedback);
      setIsSubmitting(false);
    } catch (error) {
      console.log(error);
      setIsSubmitting(false);
    }
  };

  const finishInterview = async () => {
    stopMic();
    setIsMicOn(false);
    setFinishError("");
    setIsFinishing(true);

    try {
      const result = await axios.post(ServerUrl + "/api/interview/finish", {
        interviewId
      }, { withCredentials: true });

      onFinish(result.data);
      // Note: don't clear isFinishing here — parent is about to unmount
      // this component by switching steps, so there's no need and no
      // risk of a flash back to the answer UI.
    } catch (error) {
      console.log(error);
      setIsFinishing(false);
      setFinishError(
        "Something went wrong while generating your report. Please try again."
      );
    }
  };

  const handleNext = async () => {
    // Check whether this was the last question BEFORE touching any
    // state — clearing answer/feedback first was causing the UI to
    // flash back into the "answer this question" view on the final
    // question, right when the user expected a results screen.
    if (isLastQuestion) {
      await finishInterview();
      return;
    }

    setAnswer("");
    setFeedback("");

    await speakText("Alright, lets move to the next question.");

    setCurrentIndex(currentIndex + 1);
    setTimeout(() => {
      if (isMicOn) startMic();
    }, 500);
  };

  // ---- Auto-submit when time runs out ----
  useEffect(() => {
    if (isIntroPhase) return;
    if (!currentQuestion) return;

    if (timeLeft === 0 && !isSubmitting && !feedback) {
      submitAnswer();
    }
  }, [timeLeft]);

  // ---- Cleanup on unmount ----
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
        recognitionRef.current.abort();
      }
      window.speechSynthesis.cancel();
    };
  }, []);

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
              <span className="text-sm text-gray-500">
                Interview Status
              </span>
              {isAIPlaying && (
                <span className='text-sm font-semibold text-emerald-600'>
                  AI Speaking
                </span>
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
            </div>

            {finishError && (
              <div className='mb-4 bg-red-50 border border-red-200 text-red-600 text-sm p-4 rounded-xl'>
                {finishError}
              </div>
            )}

            {!feedback ? (
              <div className='flex items-center gap-4 mt-6'>
                <motion.button
                  onClick={toggleMic}
                  disabled={isFinishing}
                  whileTap={{ scale: 0.95 }}
                  className="w-12 h-12 sm:w-14 flex items-center justify-center rounded-full bg-black text-white shadow-lg disabled:opacity-50">
                  {isMicOn ? <FaMicrophone size={20} /> : <FaMicrophoneSlash size={20} />}
                </motion.button>

                <motion.button
                  onClick={submitAnswer}
                  disabled={isSubmitting || isFinishing}
                  whileTap={{ scale: 0.95 }}
                  className='flex-1 bg-gradient-to-r from-emerald-600 to-teal-500 text-white py-3 sm:py-4 rounded-2xl shadow-lg hover:opacity-90 transition font-semibold disabled:bg-gray-500'>
                  {isSubmitting ? "Submitting" : "Submit Answer"}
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