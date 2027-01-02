export const css = `
.dshf{display:flex;flex-direction:column;gap:14px;color:var(--dsw-alias-label-primary);font-size:13px;line-height:20px}
.dshf p,.dshf h3,.dshf h4,.dshf ul{margin:0;padding:0}.dshf ul{list-style:none}
.dshf-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px}.dshf-grow{flex:1;min-width:0}
.dshf input[type=search]{flex:1;min-width:180px}
.dshf input[type=search],.dshf select,.dshf-btn{height:32px;box-sizing:border-box;padding:0 10px;border:1px solid var(--dsw-alias-border-l3);border-radius:8px;background:transparent;color:inherit;font:inherit}
.dshf select option{color:#111;background:#fff}
.dshf-btn{cursor:pointer;white-space:nowrap}.dshf-btn:hover{background:var(--dsw-alias-interactive-bg-hover)}.dshf-btn:disabled{opacity:.5;cursor:default}
.dshf-btn[aria-pressed=true]{background:var(--dsw-alias-interactive-bg-hover);font-weight:600}
.dshf-main{background:#4d6bfe!important;border-color:#4d6bfe!important;color:#fff!important}
.dshf :focus-visible{outline:2px solid #4d6bfe;outline-offset:2px}
.dshf-card{display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid var(--dsw-alias-border-l3)}
.dshf-icon{width:40px;height:40px;flex:none;border-radius:10px;object-fit:cover;background:var(--dsw-alias-interactive-bg-hover)}
.dshf-name{border:0;padding:0;background:none;color:inherit;font:inherit;font-size:14px;font-weight:600;text-align:left;cursor:pointer;overflow-wrap:anywhere}
.dshf-desc{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;color:var(--dsw-alias-label-secondary)}
.dshf-muted{color:var(--dsw-alias-label-tertiary);font-size:12px;overflow-wrap:anywhere}
.dshf-tag{padding:0 7px;border-radius:6px;font-size:11px;line-height:18px;background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary);white-space:nowrap}
.dshf-ok{color:#0f8a5f}.dshf-bad{color:#d14343}.dshf-warn{color:#b26a00}
.dshf .dshf-note{padding:10px 12px;border-radius:10px;background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary)}
.dshf-panel{height:100%;box-sizing:border-box;overflow-y:auto;color:var(--dsw-alias-label-primary)}
.dshf-page{max-width:920px;margin:0 auto;padding:32px 24px 48px;display:flex;flex-direction:column;gap:18px}.dshf-page h1{margin:0;font-size:22px;line-height:30px;font-weight:600}
.dshf-page>div>.dshf-btn{height:32px;padding:0 10px;border:1px solid var(--dsw-alias-border-l3);border-radius:8px;background:transparent;color:inherit;font-size:13px}
.dshf-dialog:not([open]){display:none}.dshf-dialog{width:min(440px,calc(100vw - 32px));box-sizing:border-box;margin:auto;padding:22px;border:1px solid var(--dsw-alias-border-l3);border-radius:16px;background:var(--dsw-alias-bg-layer-1,Canvas);overflow-wrap:anywhere}
.dshf-dialog::backdrop{background:rgb(0 0 0/.4)}.dshf-end{justify-content:flex-end}.dshf .dshf-reason{max-height:160px;overflow:auto;white-space:pre-wrap;font-size:12px}
.dshf input:not([type=search]):not([type=checkbox]):not([type=file]){height:32px;box-sizing:border-box;padding:0 10px;border:1px solid var(--dsw-alias-border-l3);border-radius:8px;background:transparent;color:inherit;font:inherit}
.dshf-star{width:32px;height:32px;flex:none;border:0;border-radius:8px;background:none;color:var(--dsw-alias-label-tertiary);font-size:18px;cursor:pointer}.dshf-star[aria-pressed=true]{color:#e5484d}
.dshf-link{border:0;padding:0;background:none;color:#4d6bfe;font:inherit;cursor:pointer}.dshf-link:disabled{opacity:.5}
.dshf-ai{padding:12px 14px;border:1px solid var(--dsw-alias-border-l3);border-radius:12px}.dshf-ai li:last-child{border-bottom:0}
.dshf-switch{position:relative;width:36px;height:20px;flex:none;border:0;border-radius:10px;background:var(--dsw-alias-label-tertiary);cursor:pointer}.dshf-switch::after{content:"";position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:#fff;transition:left .15s}
.dshf-switch[aria-checked=true]{background:#4d6bfe}.dshf-switch[aria-checked=true]::after{left:18px}.dshf-switch:disabled{opacity:.5;cursor:default}
.dshf-file{display:inline-flex;align-items:center}.dshf-file input{position:absolute;width:1px;height:1px;opacity:0}.dshf-file:focus-within{outline:2px solid #4d6bfe}.dshf-edit{padding:10px 0 12px 52px}
.dshf-badge{display:inline-block;min-width:16px;box-sizing:border-box;margin-left:6px;padding:0 5px;border-radius:8px;background:#4d6bfe;color:#fff;font-size:11px;line-height:16px;text-align:center;font-weight:600}.dshf-dot{display:block;width:7px;height:7px;border-radius:50%;background:#4d6bfe}
.dshf-shots{display:flex;gap:10px;overflow-x:auto;padding-bottom:6px!important}.dshf-shots li{flex:none}.dshf-shots li[hidden]{display:none}.dshf-shots button{display:block;padding:0;border:1px solid var(--dsw-alias-border-l3);border-radius:10px;overflow:hidden;background:var(--dsw-alias-interactive-bg-hover);cursor:zoom-in}.dshf-shots img{display:block;height:190px;min-width:120px;max-width:420px;object-fit:cover}
.dshf-wait{height:0;overflow:hidden;margin-bottom:-14px}
.dshf-light:not([open]){display:none}.dshf-light{max-width:94vw;max-height:94vh;box-sizing:border-box;margin:auto;padding:14px;align-items:center;border:0;border-radius:14px;background:var(--dsw-alias-bg-layer-1,Canvas)}.dshf-light::backdrop{background:rgb(0 0 0/.7)}.dshf-light img{max-width:100%;max-height:calc(94vh - 80px);object-fit:contain}
.dshf-stack{display:flex;flex-direction:column;gap:12px}.dshf-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:14px}.dshf-theme{min-width:0;padding:8px;border:1px solid var(--dsw-alias-border-l3);border-radius:12px}.dshf-theme[data-on]{border-color:#4d6bfe}.dshf-theme strong{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dshf-open{display:flex;flex-direction:column;gap:4px;width:100%;padding:0;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}
.dshf-cover{position:relative;display:flex;align-items:center;justify-content:center;aspect-ratio:16/10;margin-bottom:6px;border-radius:8px;overflow:hidden;background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-tertiary);font-size:28px}.dshf-cover img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.dshf-comments{padding-top:14px;border-top:1px solid var(--dsw-alias-border-l3)}.dshf-comment{padding:10px 0;border-bottom:1px solid var(--dsw-alias-border-l3);overflow-wrap:anywhere}.dshf a.dshf-btn{display:inline-flex;align-items:center;text-decoration:none;color:inherit}
.dshf .dshf-changes{display:flex;flex-direction:column;gap:10px;max-height:320px;overflow:auto;margin:6px 0 12px 52px}.dshf-cloud{display:flex;flex-direction:column;gap:10px}.dshf-cloud input[type=url]{min-width:200px}
.dshf-alts{margin:4px 0 8px 52px}.dshf h3{font-size:18px;line-height:26px}.dshf h4{font-size:14px}
.dshf-intro{white-space:pre-line;color:var(--dsw-alias-label-secondary)}.dshf a{color:#4d6bfe}
`;
