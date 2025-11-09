import React, { useState } from 'react';
import PropTypes from 'prop-types';

const PDFViewer = ({ url, className = '' }) => {
  const [hasError, setHasError] = useState(false);
  const [loading, setLoading] = useState(true);
  const objectRef = React.useRef(null);

  // Add data: or blob: if it's a base64 or blob URL
  const safeUrl = url.startsWith('data:') || url.startsWith('blob:') ? url : url;

  React.useEffect(() => {
    const objectElement = objectRef.current;
    if (objectElement) {
      const handleError = () => {
        setHasError(true);
        setLoading(false);
      };

      const handleLoad = () => {
        setLoading(false);
      };

      objectElement.addEventListener('error', handleError);
      objectElement.addEventListener('load', handleLoad);

      return () => {
        objectElement.removeEventListener('error', handleError);
        objectElement.removeEventListener('load', handleLoad);
      };
    }
  }, []);

  return (
    <div className={`pdf-viewer relative ${className}`}>
      {loading && !hasError && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#16213E]/40">
          <div className="text-[#B8C1EC] text-sm">Loading PDF...</div>
        </div>
      )}
      {!hasError ? (
        <object
          ref={objectRef}
          data={safeUrl}
          type="application/pdf"
          className="w-full h-full"
        >
          <iframe
            src={safeUrl}
            className="w-full h-full border-0 rounded"
            onLoad={() => setLoading(false)}
            onError={() => {
              setHasError(true);
              setLoading(false);
            }}
            title="PDF Preview"
          />
        </object>
      ) : (
        <div className="bg-[#16213E]/40 text-[#B8C1EC] rounded p-4 text-center text-xs h-full flex items-center justify-center">
          <div>
            <div className="mb-2">Failed to load PDF preview.</div>
            <a 
              href={safeUrl} 
              target="_blank" 
              rel="noopener noreferrer"
              className="text-cyan-400 hover:underline"
            >
              Open PDF in new tab
            </a>
          </div>
        </div>
      )}
    </div>
  );
};

PDFViewer.propTypes = {
  url: PropTypes.string.isRequired,
  className: PropTypes.string,
};

export default PDFViewer;