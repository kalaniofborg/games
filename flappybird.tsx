//See if i can customize this with different characters and colors <3 

import React, { useEffect, useRef, useState, useCallback } from 'react';

const FlappyBird: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [bestScore, setBestScore] = useState(0);
  const [currentScore, setCurrentScore] = useState(0);
  const [imageLoaded, setImageLoaded] = useState(false);
  
  // Game state using refs to avoid re-renders during animation
  const gameStateRef = useRef({
    gamePlaying: false,
    gravity: 0.5,
    speed: 6.2,
    size: [51, 36] as const,
    jump: -11.5,
    index: 0,
    flight: -11.5,
    flyHeight: 0,
    pipes: [] as [number, number][],
    img: null as HTMLImageElement | null,
    animationId: null as number | null,
    currentScore: 0,
    bestScore: 0
  });

  const pipeWidth = 78;
  const pipeGap = 270;

  const pipeLoc = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return 0;
    return (Math.random() * ((canvas.height - (pipeGap + pipeWidth)) - pipeWidth)) + pipeWidth;
  }, []);

  const setup = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    gameStateRef.current.currentScore = 0;
    gameStateRef.current.flight = gameStateRef.current.jump;
    gameStateRef.current.flyHeight = (canvas.height / 2) - (gameStateRef.current.size[1] / 2);
    
    // Setup first 3 pipes
    gameStateRef.current.pipes = Array(3).fill(null).map((_, i) => [
      canvas.width + (i * (pipeGap + pipeWidth)), 
      pipeLoc()
    ]);
    
    setCurrentScore(0);
  }, [pipeLoc]);

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx || !gameStateRef.current.img || !imageLoaded) {
      gameStateRef.current.animationId = window.requestAnimationFrame(render);
      return;
    }

    const state = gameStateRef.current;
    const { gamePlaying, gravity, speed, size, img } = state;
    
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Increment animation index
    state.index++;
    
    // Background rendering - two parts for seamless scrolling
    const bgOffset = (state.index * (speed / 2)) % canvas.width;
    
    try {
      // Background first part 
      ctx.drawImage(
        img, 0, 0, canvas.width, canvas.height, 
        -bgOffset + canvas.width, 0, canvas.width, canvas.height
      );
      
      // Background second part
      ctx.drawImage(
        img, 0, 0, canvas.width, canvas.height, 
        -bgOffset, 0, canvas.width, canvas.height
      );
    } catch (e) {
      console.error('Error drawing background:', e);
      // Fallback background
      ctx.fillStyle = '#70c5ce';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    
    const cTenth = canvas.width / 10;

    // Pipe display and logic
    if (gamePlaying) {
      state.pipes.forEach((pipe) => {
        // Move pipe
        pipe[0] -= speed;
        
        try {
          // Draw top pipe
          ctx.drawImage(
            img, 432, 588 - pipe[1], pipeWidth, pipe[1], 
            pipe[0], 0, pipeWidth, pipe[1]
          );
          
          // Draw bottom pipe
          ctx.drawImage(
            img, 432 + pipeWidth, 108, pipeWidth, canvas.height - pipe[1] + pipeGap, 
            pipe[0], pipe[1] + pipeGap, pipeWidth, canvas.height - pipe[1] + pipeGap
          );
        } catch (e) {
          console.error('Error drawing pipes:', e);
          // Fallback pipe rendering
          ctx.fillStyle = '#228B22';
          ctx.fillRect(pipe[0], 0, pipeWidth, pipe[1]);
          ctx.fillRect(pipe[0], pipe[1] + pipeGap, pipeWidth, canvas.height - pipe[1] - pipeGap);
        }
        
        // Score point and create new pipe when pipe goes off screen
        if (pipe[0] <= -pipeWidth) {
          state.currentScore++;
          state.bestScore = Math.max(state.bestScore, state.currentScore);
          
          // Update React state
          setCurrentScore(state.currentScore);
          setBestScore(state.bestScore);
          
          // Remove current pipe and add new one
          state.pipes = [
            ...state.pipes.slice(1), 
            [state.pipes[state.pipes.length - 1][0] + pipeGap + pipeWidth, pipeLoc()]
          ];
        }
        
        // Collision detection
        const birdLeft = cTenth;
        const birdRight = cTenth + size[0];
        const birdTop = state.flyHeight;
        const birdBottom = state.flyHeight + size[1];
        
        const pipeLeft = pipe[0];
        const pipeRight = pipe[0] + pipeWidth;
        const topPipeBottom = pipe[1];
        const bottomPipeTop = pipe[1] + pipeGap;
        
        // Check if bird overlaps with pipe horizontally
        const horizontalOverlap = birdRight >= pipeLeft && birdLeft <= pipeRight;
        
        // Check if bird hits top or bottom pipe
        const hitsTopPipe = birdTop <= topPipeBottom;
        const hitsBottomPipe = birdBottom >= bottomPipeTop;
        
        if (horizontalOverlap && (hitsTopPipe || hitsBottomPipe)) {
          state.gamePlaying = false;
          setup();
        }
      });
    }

    // Draw bird
    try {
      if (gamePlaying) {
        // Animated bird sprite (cycles through 3 frames)
        const spriteFrame = Math.floor((state.index % 9) / 3);
        ctx.drawImage(
          img, 432, spriteFrame * size[1], size[0], size[1],
          cTenth, state.flyHeight, size[0], size[1]
        );
        
        // Apply gravity
        state.flight += gravity;
        state.flyHeight = Math.min(state.flyHeight + state.flight, canvas.height - size[1]);
        
        // Check ground collision
        if (state.flyHeight >= canvas.height - size[1]) {
          state.gamePlaying = false;
          setup();
        }
      } else {
        // Static bird in center when not playing
        const spriteFrame = Math.floor((state.index % 9) / 3);
        ctx.drawImage(
          img, 432, spriteFrame * size[1], size[0], size[1],
          (canvas.width / 2) - size[0] / 2, state.flyHeight, size[0], size[1]
        );
        state.flyHeight = (canvas.height / 2) - (size[1] / 2);
        
        // Draw welcome text
        ctx.fillStyle = 'white';
        ctx.strokeStyle = 'black';
        ctx.lineWidth = 2;
        ctx.font = 'bold 20px courier';
        ctx.strokeText(`Best score : ${state.bestScore}`, 85, 245);
        ctx.fillText(`Best score : ${state.bestScore}`, 85, 245);
        ctx.strokeText('Click to play', 125, 535);
        ctx.fillText('Click to play', 125, 535);
      }
    } catch (e) {
      console.error('Error drawing bird:', e);
      // Fallback bird rendering
      ctx.fillStyle = '#FFD700';
      ctx.fillRect(
        gamePlaying ? cTenth : (canvas.width / 2) - size[0] / 2, 
        state.flyHeight, 
        size[0], 
        size[1]
      );
    }
    
    // Continue animation
    state.animationId = window.requestAnimationFrame(render);
  }, [setup, pipeLoc, imageLoaded]);

  const handleClick = useCallback(() => {
    if (!gameStateRef.current.gamePlaying) {
      gameStateRef.current.gamePlaying = true;
    }
    gameStateRef.current.flight = gameStateRef.current.jump;
  }, []);

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = "anonymous"; // Add this for CORS
    img.src = "https://i.ibb.co/Q9yv5Jk/flappy-bird-set.png";
    
    const handleImageLoad = () => {
      console.log('Image loaded successfully');
      gameStateRef.current.img = img;
      setImageLoaded(true);
      setup();
      render();
    };
    
    const handleImageError = (e: Event) => {
      console.error('Failed to load image:', e);
      // Create a fallback colored rectangle as the "sprite sheet"
      const canvas = document.createElement('canvas');
      canvas.width = 1000;
      canvas.height = 1000;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        // Create a basic sprite sheet with colored rectangles
        ctx.fillStyle = '#70c5ce';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // Bird sprites
        ctx.fillStyle = '#FFD700';
        ctx.fillRect(432, 0, 51, 36);
        ctx.fillRect(432, 36, 51, 36);
        ctx.fillRect(432, 72, 51, 36);
        
        // Pipes
        ctx.fillStyle = '#228B22';
        ctx.fillRect(432, 108, 78, 400);
        ctx.fillRect(510, 108, 78, 400);
      }
      
      gameStateRef.current.img = canvas as unknown as HTMLImageElement;
      setImageLoaded(true);
      setup();
      render();
    };
    
    img.onload = handleImageLoad;
    img.onerror = handleImageError;

    // Global click handler for jumping (as in original)
    const globalClickHandler = (e: MouseEvent) => {
      e.preventDefault();
      gameStateRef.current.flight = gameStateRef.current.jump;
    };
    
    document.addEventListener('click', globalClickHandler);

    return () => {
      if (gameStateRef.current.animationId) {
        cancelAnimationFrame(gameStateRef.current.animationId);
      }
      document.removeEventListener('click', globalClickHandler);
    };
  }, [setup, render]);

  return (
    <div style={{
      margin: 0,
      textAlign: 'center',
      fontFamily: "'Press Start 2P', cursive",
      userSelect: 'none',
      backgroundColor: '#70c5ce',
      minHeight: '100vh'
    }}>
      <link href="https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap" rel="stylesheet" />
      
      <header style={{
        margin: '0 auto',
        width: '431px',
        paddingTop: '20px'
      }}>
        <h1 style={{
          background: imageLoaded ? "url('https://i.ibb.co/Q9yv5Jk/flappy-bird-set.png') 0% 340px" : '#4169E1',
          padding: '1.2rem 0',
          margin: 0,
          color: imageLoaded ? 'transparent' : 'white',
          height: '60px',
          backgroundSize: 'auto',
          fontSize: imageLoaded ? '0px' : '24px'
        }}>
          {imageLoaded ? '' : 'Floppy Bird'}
        </h1>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          padding: '8px 6px',
          background: '#5EE270',
          fontSize: '12px',
          color: 'black'
        }}>
          <div>Best : {bestScore}</div>
          <div>Current : {currentScore}</div>
        </div>
      </header>
      
      {!imageLoaded && (
        <div style={{ 
          color: 'white', 
          padding: '20px',
          fontSize: '14px'
        }}>
          Loading game assets...
        </div>
      )}
      
      <canvas 
        ref={canvasRef}
        width="431" 
        height="768"
        onClick={handleClick}
        style={{ 
          cursor: 'pointer',
          display: 'block',
          margin: '0 auto',
          border: '2px solid #333',
          backgroundColor: '#87CEEB'
        }}
      />
    </div>
  );
};

export default FlappyBird;

// Inspired by Julien Az
