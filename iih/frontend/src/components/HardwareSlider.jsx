import React, { useState, useRef, useEffect } from 'react';

export default function HardwareSlider({ 
  value, 
  onChange, 
  min = 0, 
  max = 100, 
  label = "Slider",
  unit = "%",
  color = "#00d4ff"
}) {
  const [isDragging, setIsDragging] = useState(false);
  const sliderRef = useRef(null);
  const [sliderWidth, setSliderWidth] = useState(0);

  useEffect(() => {
    const updateSliderWidth = () => {
      if (sliderRef.current) {
        setSliderWidth(sliderRef.current.offsetWidth);
      }
    };

    updateSliderWidth();
    window.addEventListener('resize', updateSliderWidth);
    return () => window.removeEventListener('resize', updateSliderWidth);
  }, []);

  const handleMouseDown = (e) => {
    setIsDragging(true);
    updateValue(e.clientX);
  };

  const handleMouseMove = (e) => {
    if (isDragging) {
      updateValue(e.clientX);
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  const updateValue = (clientX) => {
    if (sliderRef.current) {
      const rect = sliderRef.current.getBoundingClientRect();
      const x = clientX - rect.left;
      const percentage = Math.max(0, Math.min(1, x / rect.width));
      const newValue = Math.round(min + (max - min) * percentage);
      onChange(newValue);
    }
  };

  useEffect(() => {
    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      return () => {
        document.removeEventListener('mousemove', handleMouseMove);
        document.removeEventListener('mouseup', handleMouseUp);
      };
    }
  }, [isDragging]);

  const percentage = ((value - min) / (max - min)) * 100;
  const thumbPosition = (percentage / 100) * sliderWidth;

  return (
    <div className="hardware-slider-container">
      <div className="hardware-slider-label">
        <span>{label}</span>
        <span className="hardware-slider-value">{value}{unit}</span>
      </div>
      <div 
        ref={sliderRef}
        className="hardware-slider"
        onMouseDown={handleMouseDown}
        style={{ 
          background: `linear-gradient(90deg, #1a1a1a 0%, #262626 100%)`,
          cursor: isDragging ? 'grabbing' : 'grab'
        }}
      >
        <div 
          className="hardware-slider-track"
          style={{ 
            width: `${percentage}%`,
            background: `linear-gradient(90deg, ${color} 0%, ${color}dd 100%)`
          }}
        />
        <div 
          className="hardware-slider-thumb"
          style={{ 
            left: `${thumbPosition}px`,
            transform: 'translate(-50%, -50%)',
            width: isDragging ? '28px' : '24px',
            height: isDragging ? '28px' : '24px',
            boxShadow: isDragging 
              ? `0 4px 16px ${color}66, 0 2px 8px rgba(0, 0, 0, 0.4)` 
              : '0 2px 8px rgba(0, 0, 0, 0.3)',
            border: isDragging ? `2px solid ${color}` : '2px solid transparent'
          }}
        />
      </div>
      <div className="hardware-slider-marks">
        <span>{min}{unit}</span>
        <span>{Math.round((min + max) / 2)}{unit}</span>
        <span>{max}{unit}</span>
      </div>
    </div>
  );
}
