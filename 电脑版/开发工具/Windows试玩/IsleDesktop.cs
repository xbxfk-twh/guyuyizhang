// Windows x64 host. Public builds load only the adjacent, verified PC game.
using System;
using System.Drawing;
using System.IO;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

sealed class IsleDesktop : Form
{
#if ITCH_WINDOWS
    const string Host = "isle-itch.example";
    const string Profile = "Itch";
#else
    const string Host = "isle-playtest.example";
    const string Profile = "Playtest";
#endif
    const string Url = "https://" + Host + "/index.html";
    const string Title = "孤屿遗章";
    readonly WebView2 web = new WebView2();
    readonly string source, userData, probe, scratch;
#if !ITCH_WINDOWS
    readonly JavaScriptSerializer json = new JavaScriptSerializer { MaxJsonLength = 8 * 1024 * 1024 };
#endif
    bool closing, finished, loaded, fullscreen;
    readonly TaskCompletionSource<bool> exported = new TaskCompletionSource<bool>();
    int pendingDownloads;
    Rectangle restoreBounds;
    FormWindowState restoreState;

    [STAThread]
    static int Main(string[] args)
    {
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
#if ITCH_WINDOWS
        if (args.Length != 0) return 2;
        args = new string[] { Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "Game") };
#endif
        bool test = args.Length == 3;
        if (args.Length != 1 && !test) return 2;
        bool first;
        using (var gate = new Mutex(true, test ? null : @"Local\IsleOfLostChapters." + Profile, out first))
        {
            if (!first) {
                MessageBox.Show("游戏已在运行，请切换到原窗口。", Title);
                return 1;
            }
            try {
                string dir = Path.GetFullPath(args[0]);
                if (!File.Exists(Path.Combine(dir, "index.html")) ||
                    !File.Exists(Path.Combine(dir, "js", "ui", "steam-controls.js")))
                    throw new IOException("请解压完整的游戏文件夹后再打开。\r\nExtract the entire folder before launching.");
                Application.Run(new IsleDesktop(dir, test ? args[1] : "", test ? args[2] : ""));
                return Environment.ExitCode;
            }
            catch (Exception ex) {
                if (!test) MessageBox.Show(ex.Message, Title, MessageBoxButtons.OK, MessageBoxIcon.Warning);
                return 3;
            }
            finally { gate.ReleaseMutex(); }
        }
    }

    IsleDesktop(string dir, string mode, string testPath)
    {
        source = dir;
        probe = mode;
        scratch = testPath;
        if (probe.Length != 0) {
            if (!File.Exists(Path.Combine(scratch, "disposable.test")) ||
                !Path.GetFileName(scratch).StartsWith("IsleProbe-", StringComparison.Ordinal) ||
                (probe != "fresh" && probe != "upgrade" && probe != "import"))
                throw new InvalidOperationException("Expected an isolated test directory.");
            userData = Path.Combine(scratch, probe == "import" ? "other-profile" : "test-profile");
        } else {
            userData = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                "GuyuYizhang", Profile, "Profile");
        }
        Text = Title;
#if ITCH_WINDOWS
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
#endif
        BackColor = Color.FromArgb(15,14,11);
        MinimumSize = SizeFromClientSize(new Size(1024,576));
        ClientSize = new Size(1280,720);
        StartPosition = FormStartPosition.CenterScreen;
        if (probe.Length != 0) {
            StartPosition = FormStartPosition.Manual; Location = new Point(-26000,-26000); ShowInTaskbar = false;
        } else {
            if (Screen.PrimaryScreen.WorkingArea.Width < Width || Screen.PrimaryScreen.WorkingArea.Height < Height)
                WindowState = FormWindowState.Maximized;
        }
        web.Dock = DockStyle.Fill;
        web.DefaultBackgroundColor = BackColor;
        Controls.Add(web);
        Shown += Start;
        FormClosing += BeforeClosing;
    }

    void TraceResult(string line)
    {
        if (probe.Length != 0) File.AppendAllText(Path.Combine(scratch,probe + ".log"),line + "\r\n",Encoding.UTF8);
    }

    void Error(Exception ex)
    {
        Environment.ExitCode = 4;
        if (probe.Length == 0)
            MessageBox.Show(this, ex.Message + "\r\n请确认已安装 Microsoft Edge WebView2 运行时。\r\nMicrosoft Edge WebView2 Runtime is required.", Title,MessageBoxButtons.OK,MessageBoxIcon.Error);
        else TraceResult(ex.ToString());
        finished=true;Close();
    }

    const string FeedbackUrl = "https://www.taptap.cn/survey/6b2d55bad27b93fd8a752c44";
    static bool Local(string address) {
        Uri uri;
        return Uri.TryCreate(address,UriKind.Absolute,out uri) && uri.Scheme=="https" &&
               uri.Host==Host && uri.IsDefaultPort && uri.AbsolutePath=="/index.html";
    }

    async void Start(object sender, EventArgs args)
    {
        try {
            var env = await CoreWebView2Environment.CreateAsync(null, userData);
            await web.EnsureCoreWebView2Async(env);
            var core = web.CoreWebView2;
            core.SetVirtualHostNameToFolderMapping(Host,source,CoreWebView2HostResourceAccessKind.DenyCors);
            core.Settings.AreDefaultContextMenusEnabled=false;
            core.Settings.AreDevToolsEnabled=false;
            core.Settings.AreBrowserAcceleratorKeysEnabled=false;
            core.Settings.IsStatusBarEnabled=false;
            core.Settings.IsZoomControlEnabled=false;
            core.Settings.IsWebMessageEnabled=false;
            core.Settings.AreHostObjectsAllowed=false;
            core.Settings.IsPasswordAutosaveEnabled=false;
            core.Settings.IsGeneralAutofillEnabled=false;
            core.NavigationStarting += (s,e)=>{ if(!Local(e.Uri))e.Cancel=true; };
            core.NewWindowRequested += (s,e)=>{
                e.Handled=true;
                if(probe.Length!=0 || !e.IsUserInitiated || !Local(core.Source) ||
                   !String.Equals(e.Uri, FeedbackUrl, StringComparison.Ordinal)) return;
                try {
                    using (System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo(FeedbackUrl){UseShellExecute=true})) {}
                } catch(System.ComponentModel.Win32Exception) { /* The form also displays a QR code. */ }
                  catch(InvalidOperationException) {}
            };
            core.PermissionRequested += (s,e)=>{e.State=CoreWebView2PermissionState.Deny;};
            core.DownloadStarting += OnDownload;
            core.ContainsFullScreenElementChanged += (s,e)=> ToggleFullscreen(core.ContainsFullScreenElement);
            core.NavigationCompleted += async (s,e)=>{
                if(!e.IsSuccess) {
                    if(!loaded) Error(new IOException("游戏页面加载失败 " + e.WebErrorStatus));
                    return;
                }
                loaded=true;web.Focus();
#if !ITCH_WINDOWS
                if(probe.Length==0)return;
                try { await Verify();finished=true;Close(); }
                catch(Exception err){Error(err);}
#else
                await Task.CompletedTask;
#endif
            };
            // This desktop entry is for the local campaign. The LAN game has its own origin.
            core.AddWebResourceRequestedFilter("*", CoreWebView2WebResourceContext.All);
            core.WebResourceRequested += (s,e)=>{
                Uri uri;
                if(Uri.TryCreate(e.Request.Uri, UriKind.Absolute, out uri) &&
                   (uri.Scheme=="http" || uri.Scheme=="https") &&
                   !(uri.Scheme=="https" && uri.Host==Host && uri.IsDefaultPort)){
                    e.Response=env.CreateWebResourceResponse(Stream.Null,403,"Offline","Content-Type: text/plain");
                    TraceResult("BLOCK external request");
                }
            };
#if !ITCH_WINDOWS
            if(probe.Length!=0) {
                await core.CallDevToolsProtocolMethodAsync("Network.enable", "{}");
                await core.CallDevToolsProtocolMethodAsync("Network.overrideNetworkState",
                    @"{""offline"":true,""latency"":0,""downloadThroughput"":0,""uploadThroughput"":0}");
            }
#endif
            core.Navigate(Url);
        } catch(Exception ex){Error(ex);}
    }

    async void OnDownload(object sender, CoreWebView2DownloadStartingEventArgs e)
    {
        var op=e.DownloadOperation;
        if(!op.Uri.StartsWith("blob:https://"+Host+"/",StringComparison.Ordinal) ||
           !e.ResultFilePath.EndsWith(".txt",StringComparison.OrdinalIgnoreCase)){
            e.Cancel=true;return;
        }
        var deferral=e.GetDeferral();
        pendingDownloads++;
        try {
            await Task.Yield();
            if(probe.Length!=0)e.ResultFilePath=Path.Combine(scratch,"export.txt");
            else using(var dialog=new SaveFileDialog()){
                dialog.Filter="备份文件 (*.txt)|*.txt";dialog.Title="保存备份";
                dialog.FileName=Path.GetFileName(e.ResultFilePath);
                if(dialog.ShowDialog(this)!=DialogResult.OK){e.Cancel=true;return;}
                e.ResultFilePath=dialog.FileName;
            }
            e.Handled=true;
            op.StateChanged += ObserveDownload;
        } catch (Exception ex) {
            e.Cancel=true;TraceResult(ex.Message);
        } finally {
            if(e.Cancel)pendingDownloads--;
            deferral.Complete();
        }
    }

    void ObserveDownload(object sender,object args)
    {
        var op=(CoreWebView2DownloadOperation)sender;
        if(op.State==CoreWebView2DownloadState.InProgress)return;
        op.StateChanged-=ObserveDownload;
        pendingDownloads--;
        bool complete=op.State==CoreWebView2DownloadState.Completed;
        if(probe.Length!=0)exported.TrySetResult(complete);
        else if(!complete)BeginInvoke(new Action(()=>MessageBox.Show(this,"备份没有写完，请重新选择保存位置。",Title)));
        if(closing && pendingDownloads==0){closing=false;BeginInvoke(new Action(Close));}
    }

    void ToggleFullscreen(bool target)
    {
        if(fullscreen==target)return;
        fullscreen=target;
        if(fullscreen){
            var screen=Screen.FromControl(this);
            restoreState=WindowState;restoreBounds=restoreState==FormWindowState.Normal?Bounds:RestoreBounds;
            WindowState=FormWindowState.Normal;FormBorderStyle=FormBorderStyle.None;Bounds=screen.Bounds;
        } else {
            FormBorderStyle=FormBorderStyle.Sizable;Bounds=restoreBounds;WindowState=restoreState;
        }
    }

    protected override bool ProcessCmdKey(ref Message msg,Keys keys)
    {
        if(keys==Keys.F11 || keys==(Keys.Alt|Keys.Enter)){
            if(web.CoreWebView2!=null && web.CoreWebView2.ContainsFullScreenElement)
                web.CoreWebView2.ExecuteScriptAsync("document.exitFullscreen()");
            else ToggleFullscreen(!fullscreen);
            return true;
        }
        return base.ProcessCmdKey(ref msg,keys);
    }

    // Closing a native WebView can bypass beforeunload. Give the game the last write.
    async void BeforeClosing(object sender,FormClosingEventArgs e)
    {
        if(finished || !loaded || probe.Length!=0 || web.CoreWebView2==null)return;
        e.Cancel=true;
        if(closing)return;
        if(pendingDownloads>0){closing=true;return;}
        closing=true;
        await Task.Yield();
        bool ok=false;
        try{
            var save=web.CoreWebView2.ExecuteScriptAsync(
                "(function(){if(typeof Game==='undefined')return true;const r=Game.S();return !r||!!r.death||!!r.ending||Game.save().ok})()");
            if(await Task.WhenAny(save,Task.Delay(3500))==save)ok=await save=="true";
        }catch{}
        if(!ok && MessageBox.Show(this,"本次保存未完成，仍要退出吗？",Title,
              MessageBoxButtons.YesNo,MessageBoxIcon.Question,MessageBoxDefaultButton.Button2)!=DialogResult.Yes){
            closing=false;return;
        }
        finished=true;Close();
    }

#if !ITCH_WINDOWS
    async Task Check(string label,string code)
    {
        string result=await web.CoreWebView2.ExecuteScriptAsync(
            "(function(){try{"+code+"}catch(e){return String(e)}})()");
        if(result!="true")throw new InvalidOperationException(label+" failed "+result.Substring(0,Math.Min(180,result.Length)));
        TraceResult("PASS "+label);
    }

    async Task Verify()
    {
        var core=web.CoreWebView2;
        for(int i=0;i<160;i++){
            if(await core.ExecuteScriptAsync("!!document.querySelector('#btn-new')")=="true")break;
            await Task.Delay(150);
        }
        await Check("offline browser state","return navigator.onLine===false");
        await Check("local desktop", "return location.hostname==='"+Host+"'&&window.GUYU_CHANNEL==='steam'&&!window.GuyuSaveBridge&&!!document.querySelector('#btn-new')&&!document.querySelector('#btn-coop')");
        if(probe=="fresh"){
            await Check("empty profile", "return !Game.hasSave()");
            await Check("test journey", @"Game.newGame('hunter','normal');Game.markBatchTipSeen();Game.S().tut=null;
                Game.S().day=13;Game.S().scene='forest';Game.S().inv.wood=11;UI.begin();
                document.querySelector('#modal .modal-x')?.click();UI.render();return Game.save().ok");
        }else if(probe=="upgrade"){
            await Check("continue via title","if (!document.querySelector('#btn-load'))return false;document.querySelector('#btn-load').click();return true");
        }else{
            string code=File.ReadAllText(Path.Combine(scratch,"export.txt"),Encoding.UTF8).Trim();
            await Check("preview leaves original alone", "const code="+json.Serialize(code)+@";
                if(Game.hasSave())return false;
                document.querySelector('#btn-bak').click();document.querySelector('[data-codex=import]').click();
                const t=document.querySelector('#codex-text');t.value=code;t.dispatchEvent(new Event('input'));
                const ok=document.querySelector('#codex-preview').textContent.includes('13');
                document.querySelector('#codex-do').click();return ok&&!Game.hasSave()");
            await Task.Delay(300);
            await Check("confirm import", @"const btn=[...document.querySelectorAll('#modal button')].find(b=>b.textContent.includes('确认导入'));
                if(!btn)return false;btn.click();return Game.hasSave()");
        }
        await Task.Delay(1100);
        await Check("state", "const s=Game.S();return s.day===13&&s.scene==='forest'&&s.inv.wood===11&&s.identity==='hunter'");
        await Check("forest artwork", "return !!document.querySelector('[data-hotspot=companion-dog]')&&[...document.images].every(i=>i.complete&&i.naturalWidth>0)");
        using(var image=File.Create(Path.Combine(scratch,probe+".png")))
            await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,image);
        if(probe=="fresh"){
            await Check("export through backup panel", @"UI.showTitle();
                document.querySelector('#btn-bak').click();document.querySelector('[data-codex=export]').click();
                const text=document.querySelector('#codex-text').value;
                document.querySelector('#codex-download').click();return Game.inspectCode(text).day===13");
            if(await Task.WhenAny(exported.Task,Task.Delay(15000))!=exported.Task||!await exported.Task||
               !File.Exists(Path.Combine(scratch,"export.txt")))throw new IOException("Incomplete download");
            TraceResult("PASS completed export");
        }
        TraceResult("RESULT:PASS");
    }
#endif
}
