"""화면 검사에서 노아가 말을 걸어 화면을 가리지 않게 한다 (v20270102-A). 불러오기만 하면 된다."""
from playwright.sync_api import Browser, BrowserType
OFF="try{localStorage.setItem('noah-note-visit','off')}catch(_){}"
def quiet(make):
    def run(self,*a,**k):
        made=make(self,*a,**k);made.add_init_script(OFF);return made
    return run
Browser.new_context=quiet(Browser.new_context)
Browser.new_page=quiet(Browser.new_page)
BrowserType.launch_persistent_context=quiet(BrowserType.launch_persistent_context)
