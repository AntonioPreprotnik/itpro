using System;
using System.Linq;
using Jint;
using Jint.Native;

/// <summary>
/// The network of the game. Runs core/*.js, clients.js and hq-setup.js inside the program, with the NuGet package Jint. No browser, no Node.
/// Knows nothing about Godot. In Godot: new Network(path => FileAccess.GetFileAsString("res://" + path)).
/// Not thread-safe: build it in the background if you like, but afterwards call it from one thread only.
/// </summary>
public sealed class Network
{
    static readonly string[] Files = { "core/engine.js", "core/schema.js", "core/config.js", "core/cli.js", "clients.js", "hq-setup.js" };
    readonly Engine js = new Engine();

    /// <param name="read">Gives the text of a file of the project, for example "core/engine.js".</param>
    /// <param name="saved">Text from Save(), or null for a new game.</param>
    public Network(Func<string, string> read, string? saved = null)
    {
        foreach (var f in Files) js.Execute(read(f), f);
        if (saved == null) js.Execute("var w = new ITpro.World();"); else Load(saved);
    }

    JsValue Call(string name, params object?[] args)
    {
        var w = js.GetValue("w").AsObject();
        return js.Invoke(w.Get(name), w, args);
    }

    /// <summary>New cable. Without b the other end stays in the hand. Null if a port is taken.</summary>
    public int? Plug(string a, string? b = null) { var r = Call("plug", a, b); return r.IsNull() ? null : (int)r.AsNumber(); }
    /// <summary>Free end of a cable into a port. False if that isn't possible.</summary>
    public bool Put(int cable, string end) => Call("put", cable, end).AsBoolean();
    /// <summary>Pulls one end out. Gives the cable, or null if nothing was there.</summary>
    public int? Unplug(string end) { var r = Call("unplug", end); return r.IsNull() ? null : (int)r.AsNumber(); }
    public bool Taken(string end) => Call("taken", end).AsBoolean();
    /// <summary>Power cord in or out.</summary>
    public void Cord(string thing, bool on) => Call("cord", thing, on);
    /// <summary>"staff", "guest" or null.</summary>
    public void JoinWifi(string? net) => Call("joinWifi", net);

    /// <summary>Is the link light on?</summary>
    public bool Light(string end) => Call("light", end).AsBoolean();
    public string Address(string host) => Call("address", host).AsString();
    /// <summary>How many of four pings are answered.</summary>
    public int Ping(string host, string to) => (int)Call("ping", host, to).AsNumber();
    /// <summary>"crm" or "mail".</summary>
    public bool Opens(string host, string page) => Call("opens", host, page).AsBoolean();
    public bool WinBox(string host, string? address = null) => Call("winbox", host, address).AsBoolean();
    public bool Picture(string camera) => Call("picture", camera).AsBoolean();

    /// <summary>A command in the terminal of a router or switch. Gives the lines to show.</summary>
    public string[] Terminal(string device, string command) => Call("terminal", device, command).AsArray().Select(x => x.ToString()).ToArray();
    public bool MayChange(string device) => Call("mayChange", device).AsBoolean();
    /// <summary>"read" or "full".</summary>
    public void SetUser(string group) => Call("setUser", group);
    public void Clock(int day, int hour, int minute) => Call("clock", day, hour, minute);

    public string Save() => Call("save").AsString();
    public void Load(string saved) { js.SetValue("saved", saved); js.Execute("var w = ITpro.World.load(saved);"); }

    /// <summary>For everything else, for example the menus and fields of WinBox: Json("Lab.MENU").</summary>
    public string Json(string expression) => js.Evaluate("JSON.stringify(" + expression + ")").ToString();
}
