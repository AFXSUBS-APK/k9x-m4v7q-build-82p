import fs from 'fs';
let code = fs.readFileSync('./src/App.tsx', 'utf8');

const startStr = '{/* Top Row: Style & Font & Size & Simple Formatting */}';
const endStr = '{/* Text Area */}';

const startIdx = code.indexOf(startStr);
const endIdx = code.indexOf(endStr);

if (startIdx !== -1 && endIdx !== -1) {
    const newUI = `                <div className="flex items-center gap-2">
                   <select 
                      value={subtitles[editingIndex].style}
                      onChange={(e) => updateSubtitle(editingIndex, { style: e.target.value })}
                      className="bg-[#0f121d] border border-white/10 rounded px-2 py-1.5 text-xs outline-none focus:border-cyan-500/50 appearance-none min-w-[100px]"
                    >
                      {assStylesList.map(s => <option key={s.name} value={s.name}>{s.name}</option>)}
                      {!assStylesList.some(s => s.name === 'Default') && <option value="Default">Default</option>}
                      {!assStylesList.some(s => s.name === 'Logo') && <option value="Logo">Logo</option>}
                      {!assStylesList.some(s => s.name === 'Title') && <option value="Title">Title</option>}
                    </select>
                    <button 
                      onClick={() => {
                         const styleIndex = assStylesList.findIndex(s => s.name === subtitles[editingIndex].style);
                         if (styleIndex !== -1) {
                            setEditingStyleIndex(styleIndex);
                         } else {
                            if (assStylesList.length > 0) setEditingStyleIndex(0);
                            else alert("No styles defined in this file.");
                         }
                      }}
                      className="px-3 py-1.5 bg-white/10 hover:bg-white/20 border border-white/10 rounded text-xs font-medium transition-colors"
                    >
                      Edit Style
                    </button>
                </div>\n\n                `;
    code = code.substring(0, startIdx) + newUI + code.substring(endIdx);
    fs.writeFileSync('./src/App.tsx', code);
    console.log("Replaced UI successfully");
} else {
    console.log("Could not find delimiters");
}
