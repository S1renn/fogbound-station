#pragma once
#include <SDL3/SDL.h>
#include <QJsonArray>
#include <QJsonDocument>
#include <QJsonObject>
#include <QTimer>
#include <QWebEnginePage>

// Supply the same physical button order as a standard browser Gamepad even
// when the local Qt build does not expose navigator.getGamepads for qrc pages.
class NativePad {
    QTimer timer;
    SDL_Gamepad *device = nullptr;
    SDL_JoystickID virtualId = 0;
    QWebEnginePage *page = nullptr;
    QByteArray last;
    bool initialized = false;
    bool rescan = true;
    static constexpr SDL_GamepadButton slotsByIndex[] = {
        SDL_GAMEPAD_BUTTON_SOUTH, SDL_GAMEPAD_BUTTON_EAST,
        SDL_GAMEPAD_BUTTON_WEST, SDL_GAMEPAD_BUTTON_NORTH,
        SDL_GAMEPAD_BUTTON_LEFT_SHOULDER, SDL_GAMEPAD_BUTTON_RIGHT_SHOULDER,
        SDL_GAMEPAD_BUTTON_INVALID, SDL_GAMEPAD_BUTTON_INVALID,
        SDL_GAMEPAD_BUTTON_BACK, SDL_GAMEPAD_BUTTON_START,
        SDL_GAMEPAD_BUTTON_LEFT_STICK, SDL_GAMEPAD_BUTTON_RIGHT_STICK,
        SDL_GAMEPAD_BUTTON_DPAD_UP, SDL_GAMEPAD_BUTTON_DPAD_DOWN,
        SDL_GAMEPAD_BUTTON_DPAD_LEFT, SDL_GAMEPAD_BUTTON_DPAD_RIGHT
    };
    QString layout() const {
        const auto type = SDL_GetGamepadType(device);
        if ((type>=SDL_GAMEPAD_TYPE_PS3 && type<=SDL_GAMEPAD_TYPE_PS5) ||
            SDL_GetGamepadButtonLabel(device,SDL_GAMEPAD_BUTTON_SOUTH)==SDL_GAMEPAD_BUTTON_LABEL_CROSS)
            return "ps";
        if ((type>=SDL_GAMEPAD_TYPE_NINTENDO_SWITCH_PRO && type<=SDL_GAMEPAD_TYPE_NINTENDO_SWITCH_JOYCON_PAIR) ||
            SDL_GetGamepadButtonLabel(device,SDL_GAMEPAD_BUTTON_SOUTH)==SDL_GAMEPAD_BUTTON_LABEL_B)
            return "switch";
        return "xbox";
    }
    void send(const QByteArray &sample) {
        if(last==sample)return;
        last=sample;
        page->runJavaScript("window.dispatchEvent(new CustomEvent('rail-gamepad',{detail:"+
                            QString::fromUtf8(sample)+"}))");
    }
    void poll() {
        SDL_Event event;
        while(SDL_PollEvent(&event)){
            if(event.type==SDL_EVENT_GAMEPAD_ADDED || event.type==SDL_EVENT_GAMEPAD_REMOVED)
                rescan=true;
        }
        if(device && !SDL_GamepadConnected(device)) {
            SDL_CloseGamepad(device);
            device=nullptr;
            send("null");
            rescan=true;
        }
        if(!device && rescan){
            int n=0;
            auto ids=SDL_GetGamepads(&n);
            for(int i=0;i<n && !device;i++)
                if(!virtualId || ids[i]==virtualId)device=SDL_OpenGamepad(ids[i]);
            SDL_free(ids);
            rescan=false;
        }
        if(!device)return;
        int mask=0;
        for(int i=0;i<16;i++){
            const auto key=slotsByIndex[i];
            if(key!=SDL_GAMEPAD_BUTTON_INVALID && SDL_GetGamepadButton(device,key))
                mask|=1<<i;
        }
        if(SDL_GetGamepadAxis(device,SDL_GAMEPAD_AXIS_LEFT_TRIGGER)>17000)mask|=1<<6;
        if(SDL_GetGamepadAxis(device,SDL_GAMEPAD_AXIS_RIGHT_TRIGGER)>17000)mask|=1<<7;
        QJsonArray axes;
        for(int i=0;i<4;i++){
            // Drop small noise so an idle controller sends no IPC traffic.
            int raw=SDL_GetGamepadAxis(device,static_cast<SDL_GamepadAxis>(i));
            axes.append(qAbs(raw)<2300 ? 0.0 : qRound(raw/128.0)/256.0);
        }
        const auto id=QString("sdl-%1").arg(SDL_GetGamepadID(device));
        const QJsonObject state{{"id",id},{"layout",layout()},{"mask",mask},{"axes",axes}};
        send(QJsonDocument(state).toJson(QJsonDocument::Compact));
    }
public:
    bool start(QWebEnginePage *target, bool simulate=false) {
        page=target;
        initialized=SDL_Init(SDL_INIT_GAMEPAD);
        if(!initialized)return false;
        if(simulate){
            SDL_VirtualJoystickDesc desc;
            SDL_INIT_INTERFACE(&desc);
            desc.type=SDL_JOYSTICK_TYPE_GAMEPAD;
            desc.name="Fogbound test gamepad";
            desc.naxes=SDL_GAMEPAD_AXIS_COUNT;
            desc.nbuttons=SDL_GAMEPAD_BUTTON_DPAD_RIGHT+1;
            virtualId=SDL_AttachVirtualJoystick(&desc);
            if(!virtualId)return false;
        }
        poll();
        QObject::connect(&timer,&QTimer::timeout,&timer,[this](){ poll(); });
        timer.start(10);
        return true;
    }
    QString name() const {
        return device?QString::fromUtf8(SDL_GetGamepadName(device))+" / "+layout():"no device";
    }
    void testButton(bool down) {
        if(virtualId && device){
            SDL_SetJoystickVirtualButton(SDL_GetGamepadJoystick(device),SDL_GAMEPAD_BUTTON_SOUTH,down);
            poll();
        }
    }
    ~NativePad() {
        timer.stop();
        if(device)SDL_CloseGamepad(device);
        if(virtualId)SDL_DetachVirtualJoystick(virtualId);
        if(initialized)SDL_QuitSubSystem(SDL_INIT_GAMEPAD);
    }
};
