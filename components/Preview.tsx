
import React, { useEffect, useRef } from 'react';

interface PreviewProps {
  code: string;
}

const Preview: React.FC<PreviewProps> = ({ code }) => {
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    if (!iframeRef.current || !code) return;

    // Enhanced sandbox document with better error handling and dependency resolution
    const srcDoc = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="UTF-8" />
          <script src="https://cdn.tailwindcss.com"></script>
          <!-- Load Babel Standalone for live transpilation -->
          <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
          
          <style>
            body { margin: 0; background: white; min-height: 100vh; font-family: sans-serif; overflow-x: hidden; }
            #root { height: 100%; }
          </style>

          <script type="importmap">
          {
            "imports": {
              "react": "https://esm.sh/react@18.3.1",
              "react-dom": "https://esm.sh/react-dom@18.3.1",
              "react-dom/client": "https://esm.sh/react-dom@18.3.1/client"
            }
          }
          </script>

          <script>
            // Improved error reporting
            window.onerror = function(message, source, lineno, colno, error) {
              window.parent.postMessage({
                type: 'PREVIEW_ERROR',
                error: {
                  message: message || 'Script error.',
                  line: lineno,
                  column: colno,
                  stack: error?.stack
                }
              }, '*');
              return false;
            };
            
            window.onunhandledrejection = function(event) {
              window.parent.postMessage({
                type: 'PREVIEW_ERROR',
                error: {
                  message: 'Unhandled Rejection: ' + (event.reason?.message || event.reason),
                  stack: event.reason?.stack
                }
              }, '*');
            };
          </script>
        </head>
        <body>
          <div id="root"></div>
          
          <script type="text/babel" data-presets="react,typescript">
            // We need to handle imports and exports for Babel standalone in this context
            // Babel standalone transpiles "import" into something that expects "require" or global access.
            // We'll wrap the code and simulate the React environment.
            
            (async () => {
              try {
                // Pre-load React and ReactDOM to make them available globally for the transpiled code
                const [React, ReactDOM] = await Promise.all([
                  import('react'),
                  import('react-dom/client')
                ]);
                
                window.React = React.default || React;
                window.ReactDOM = ReactDOM.default || ReactDOM;

                // Process the code:
                // 1. Remove imports because we provide them globally (simplified approach for standalone Babel)
                // 2. Wrap in a function and handle the default export
                let processedCode = \`${code.replace(/import\s+.*\s+from\s+['"].*['"];?/g, '')}\`;
                
                // Replace "export default" with a variable assignment
                if (processedCode.includes('export default')) {
                  processedCode = processedCode.replace('export default', 'window._App =');
                } else {
                  // Fallback: try to find a function named App if no default export
                  processedCode += '\\nwindow._App = typeof App !== "undefined" ? App : () => <div>No App component exported</div>;';
                }

                // Execute code
                eval(Babel.transform(processedCode, { 
                  presets: ['react', 'typescript'],
                  filename: 'app.tsx'
                }).code);

                const root = window.ReactDOM.createRoot(document.getElementById('root'));
                root.render(window.React.createElement(window._App));
                
              } catch (e) {
                console.error("Transpilation or Runtime Error:", e);
                window.parent.postMessage({
                  type: 'PREVIEW_ERROR',
                  error: {
                    message: e.message,
                    stack: e.stack
                  }
                }, '*');
              }
            })();
          </script>
        </body>
      </html>
    `;

    iframeRef.current.srcdoc = srcDoc;
  }, [code]);

  return (
    <div className="w-full h-full bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden relative">
      <iframe
        ref={iframeRef}
        title="App Preview"
        className="w-full h-full border-none"
        sandbox="allow-scripts allow-modals allow-forms allow-popups"
      />
    </div>
  );
};

export default Preview;
