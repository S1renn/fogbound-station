// Native Linux shell. Game files are compiled into Qt resources.
#include <QApplication>
#include <QIcon>
#include <QScreen>
#include <QTimer>
#include <QWebEngineFullScreenRequest>
#include <QWebEngineProfile>
#include <QWebEngineSettings>
#include <QWebEngineView>
#include <cstdio>
#include "native-pad.h"

int main(int argc, char **argv) {
    QApplication app(argc, argv);
    app.setApplicationName("FogboundStation");
    app.setOrganizationName("FogboundStation");
    app.setWindowIcon(QIcon(":/signal.svg"));
    const bool padTest = app.arguments().contains("--pad-test");
    const bool probe = app.arguments().contains("--check-controller");
    const bool check = app.arguments().contains("--self-test") || padTest || probe;
    QWebEngineProfile profile(check ? "Test" : "Player");
    QWebEngineView view(&profile);
    NativePad controller;
    view.setWindowTitle(QStringLiteral("雾谷孤站 · Fogbound Station"));
    view.setContextMenuPolicy(Qt::NoContextMenu);
    view.page()->setBackgroundColor(QColor(14,21,20));
    view.settings()->setAttribute(QWebEngineSettings::LocalStorageEnabled,true);
    view.settings()->setAttribute(QWebEngineSettings::LocalContentCanAccessRemoteUrls,false);
    view.settings()->setAttribute(QWebEngineSettings::LocalContentCanAccessFileUrls,false);
    view.settings()->setAttribute(QWebEngineSettings::FullScreenSupportEnabled,true);
    view.settings()->setAttribute(QWebEngineSettings::PlaybackRequiresUserGesture,false);
    bool maximized=false;
    QObject::connect(view.page(), &QWebEnginePage::fullScreenRequested, &view,
        [&](QWebEngineFullScreenRequest request) {
            request.accept();
            if(request.toggleOn()){
                maximized=view.isMaximized();
                view.showFullScreen();
            } else if(maximized) view.showMaximized();
            else view.showNormal();
        });
    const QSize size=app.primaryScreen()->availableSize();
    view.resize(QSize(1440,860).boundedTo(size*.9));
    if(!check || padTest || probe){
        QObject::connect(&view,&QWebEngineView::loadFinished,&app,[&](bool loaded){
            if(!loaded)return;
            if(!controller.start(view.page(),padTest)){
                if(check)app.exit(3);
                return;
            }
            if(!check)return;
            std::fprintf(stderr,"SDL gamepad: %s\n",qPrintable(controller.name()));
            if(padTest){
                QTimer::singleShot(500,&view,[&](){ controller.testButton(true); });
                QTimer::singleShot(650,&view,[&](){ controller.testButton(false); });
            }
            QTimer::singleShot(1300,&view,[&](){
                view.page()->runJavaScript(QStringLiteral(R"JS(
                    const glyph=document.querySelector('#padHints [data-key="ok"]');
                    [document.body.dataset.view,glyph?.getAttribute('aria-label'),
                     glyph?.querySelectorAll('.cap').length].join(' / ')
                )JS"),[&](const QVariant &result){
                    const QString output=result.toString();
                    std::fprintf(stderr,"Game view, confirm, caps: %s\n",qPrintable(output));
                    app.exit(output.endsWith(" / 4") && (!padTest || output.startsWith("platform")) ? 0 : 1);
                });
            });
        });
    }
    if(check) {
        view.setAttribute(Qt::WA_DontShowOnScreen);
        view.resize(900,600);
        QTimer::singleShot(20000,&app,[&](){ app.exit(2); });
        QObject::connect(&view,&QWebEngineView::loadFinished,&app,[&](bool loaded){
            if(!loaded){ app.exit(1); return; }
            if(padTest || probe)return;
            view.page()->runJavaScript(QStringLiteral(R"JS(
              (()=>{
                const start=document.querySelector('[data-a="new"]');
                if(!start)return document.body.innerText.slice(0,150);
                localStorage.clear();
                start.click();
                document.querySelector('[data-a="restart"]')?.click();
                document.querySelector('[data-a="map"]').click();
                document.querySelector('[data-index="radio"]').click();
                const ok=JSON.parse(localStorage.getItem('fogbound.dispatch.4')).target==='radio';
                localStorage.clear();
                return ok?'OK':'save error';
              })()
            )JS"),[&](const QVariant &result){
                std::fprintf(stderr, "Station startup, map and storage: %s\n",qPrintable(result.toString()));
                app.exit(result.toString()=="OK" ? 0 : 1);
            });
        });
    }
    view.load(QUrl("qrc:/index.html"));
    view.show();
    return app.exec();
}
